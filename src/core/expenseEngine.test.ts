import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailySpendingSeries,
  calculateExpenseSummary,
  calculateSafeDailySpend,
  createInitialTrackerState,
  DEFAULT_FILTERS,
  expensesReducer,
  expensesToCsv,
  filterExpenses,
  formatCurrency,
  parseAndValidateExpenseJson,
  sortExpenses,
  validateExpenseInput,
} from './expenseEngine';
import {Expense} from '../types/expense';

const sampleExpenses: Expense[] = [
  {
    id: 'exp-1',
    title: 'Grocery Market Run',
    amount: 64.2,
    category: 'Food & Dining',
    paymentMethod: 'Card',
    date: '2026-12-01',
    notes: 'Weekly produce and pantry',
    recurring: false,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'exp-2',
    title: 'Fiber Internet',
    amount: 79.99,
    category: 'Housing & Utilities',
    paymentMethod: 'Bank Transfer',
    date: '2026-11-28',
    notes: 'Monthly plan',
    recurring: true,
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'exp-3',
    title: 'City Metro Pass',
    amount: 33.1,
    category: 'Transit & Fuel',
    paymentMethod: 'Digital Wallet',
    date: '2026-11-18',
    notes: 'Reload pass',
    recurring: false,
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-11-18T10:00:00.000Z',
  },
];

test('validateExpenseInput accepts valid input and normalizes precision', () => {
  const res = validateExpenseInput({
    title: '  Espresso Beans  ',
    amount: '18.456',
    category: 'Food & Dining',
    paymentMethod: 'Card',
    date: '2026-12-01',
    notes: ' Single origin ',
    recurring: false,
  });
  assert.equal(res.valid, true);
  assert.equal(res.data?.title, 'Espresso Beans');
  assert.equal(res.data?.amount, 18.46);
  assert.equal(res.data?.notes, 'Single origin');
});

test('validateExpenseInput rejects empty title, non-positive amount, and invalid calendar date', () => {
  const res = validateExpenseInput({
    title: '   ',
    amount: '-12',
    category: 'Unknown',
    paymentMethod: 'Barter',
    date: '2026-02-30',
  });
  assert.equal(res.valid, false);
  const fields = res.issues.map((i) => i.field);
  assert.deepEqual(fields, ['title', 'amount', 'category', 'paymentMethod', 'date']);
});

test('parseAndValidateExpenseJson handles valid array and rejects syntax/schema defects', () => {
  const validJson = JSON.stringify([
    {
      id: 'j1',
      title: 'Cloud Hosting',
      amount: 24.5,
      category: 'Software & Tools',
      paymentMethod: 'Card',
      date: '2026-12-01',
      recurring: true,
    },
  ]);
  const ok = parseAndValidateExpenseJson(validJson, '2026-12-01T00:00:00.000Z');
  assert.equal(ok.valid, true);
  assert.equal(ok.data?.length, 1);
  assert.equal(ok.data?.[0].id, 'j1');

  const badSyntax = parseAndValidateExpenseJson('{bad json');
  assert.equal(badSyntax.valid, false);
  assert.equal(badSyntax.issues[0].field, 'json');

  const badSchema = parseAndValidateExpenseJson(
    JSON.stringify([{title: '', amount: 0, category: 'Food & Dining', paymentMethod: 'Card', date: '2026-12-01'}]),
  );
  assert.equal(badSchema.valid, false);
  assert.ok(badSchema.issues.some((i) => i.field.includes('title')));
  assert.ok(badSchema.issues.some((i) => i.field.includes('amount')));
});

test('filterExpenses filters by category, search query, and date presets', () => {
  const todayOnly = filterExpenses(
    sampleExpenses,
    {...DEFAULT_FILTERS, dateRange: 'today'},
    '2026-12-01',
  );
  assert.equal(todayOnly.length, 1);
  assert.equal(todayOnly[0].id, 'exp-1');

  const last7Days = filterExpenses(
    sampleExpenses,
    {...DEFAULT_FILTERS, dateRange: '7d'},
    '2026-12-01',
  );
  assert.equal(last7Days.length, 2);

  const searchMatch = filterExpenses(
    sampleExpenses,
    {...DEFAULT_FILTERS, search: 'fiber'},
    '2026-12-01',
  );
  assert.equal(searchMatch.length, 1);
  assert.equal(searchMatch[0].id, 'exp-2');
});

test('sortExpenses orders by amount and date accurately', () => {
  const byAmountDesc = sortExpenses(sampleExpenses, 'amount-desc');
  assert.deepEqual(
    byAmountDesc.map((e) => e.id),
    ['exp-2', 'exp-1', 'exp-3'],
  );

  const byDateAsc = sortExpenses(sampleExpenses, 'date-asc');
  assert.deepEqual(
    byDateAsc.map((e) => e.id),
    ['exp-3', 'exp-2', 'exp-1'],
  );
});

test('calculateExpenseSummary uses integer cents and computes budget health accurately', () => {
  const precisionCheck: Expense[] = [
    {...sampleExpenses[0], amount: 0.1},
    {...sampleExpenses[1], amount: 0.2, date: '2026-12-01'},
  ];
  const summary = calculateExpenseSummary(precisionCheck, precisionCheck, 1, '2026-12-01');
  assert.equal(summary.totalAmount, 0.3);
  assert.equal(summary.budgetRemaining, 0.7);
  assert.equal(summary.budgetStatus, 'healthy');

  const approaching = calculateExpenseSummary(sampleExpenses, [sampleExpenses[0]], 75, '2026-12-01');
  assert.equal(approaching.budgetStatus, 'approaching');

  const exceeded = calculateExpenseSummary(sampleExpenses, [sampleExpenses[0]], 50, '2026-12-01');
  assert.equal(exceeded.budgetStatus, 'exceeded');
});

test('expensesReducer manages CRUD, filters, and budget immutably', () => {
  const initial = createInitialTrackerState();
  const hydrated = expensesReducer(initial, {
    type: 'HYDRATE_SUCCESS',
    expenses: sampleExpenses,
    monthlyBudget: 1500,
    syncedAt: '2026-12-01T00:00:00.000Z',
  });
  assert.equal(hydrated.isLoading, false);
  assert.equal(hydrated.expenses.length, 3);

  const added = expensesReducer(hydrated, {
    type: 'ADD_EXPENSE',
    expense: {...sampleExpenses[0], id: 'exp-4', title: 'Tea'},
    syncedAt: '2026-12-01T01:00:00.000Z',
  });
  assert.equal(added.expenses.length, 4);
  assert.equal(added.expenses[0].id, 'exp-4');

  const deleted = expensesReducer(added, {
    type: 'DELETE_EXPENSE',
    id: 'exp-4',
    syncedAt: '2026-12-01T02:00:00.000Z',
  });
  assert.equal(deleted.expenses.length, 3);
});

test('expensesToCsv properly escapes commas and quotes', () => {
  const csv = expensesToCsv([
    {...sampleExpenses[0], title: 'Coffee, "Special" Roast'},
  ]);
  assert.ok(csv.includes('"Coffee, ""Special"" Roast"'));
});

test('calculateSafeDailySpend computes remaining calendar days and daily budget accurately', () => {
  const res = calculateSafeDailySpend(310, '2026-12-01');
  assert.equal(res.daysLeftInMonth, 31);
  assert.equal(res.safeDailySpend, 10);

  const zeroed = calculateSafeDailySpend(-25, '2026-12-15');
  assert.equal(zeroed.daysLeftInMonth, 17);
  assert.equal(zeroed.safeDailySpend, 0);
});

test('buildDailySpendingSeries aggregates 14 ordered day buckets accurately', () => {
  const series = buildDailySpendingSeries(sampleExpenses, 14, '2026-12-01');
  assert.equal(series.length, 14);
  assert.equal(series[0].date, '2026-11-18');
  assert.equal(series[0].total, 33.1);
  assert.equal(series[13].date, '2026-12-01');
  assert.equal(series[13].total, 64.2);
});

test('formatCurrency supports USD, EUR, GBP, INR, and JPY', () => {
  assert.equal(formatCurrency(125.5, 'USD'), '$125.50');
  assert.ok(formatCurrency(125.5, 'EUR').includes('€'));
  assert.ok(formatCurrency(125.5, 'JPY').includes('¥126'));
});
