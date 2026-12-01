import {
  BudgetHealthStatus,
  CategoryBreakdownItem,
  CurrencyCode,
  DailySpendingPoint,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFilterState,
  ExpenseInput,
  ExpenseSummary,
  ExpenseTrackerState,
  PAYMENT_METHODS,
  PaymentMethod,
  SortOption,
  ValidationIssue,
  ValidationResult,
} from '../types/expense';

export const DEFAULT_FILTERS: ExpenseFilterState = {
  search: '',
  category: 'all',
  paymentMethod: 'all',
  dateRange: 'all',
  sortBy: 'date-desc',
};

export const DEFAULT_MONTHLY_BUDGET = 1800;

export function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function validateExpenseInput(
  input: ExpenseInput,
): ValidationResult<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>> {
  const issues: ValidationIssue[] = [];

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length === 0) {
    issues.push({field: 'title', message: 'Title is required.'});
  } else if (title.length > 80) {
    issues.push({field: 'title', message: 'Title must be 80 characters or fewer.'});
  }

  const rawAmount = typeof input.amount === 'string' ? input.amount.trim() : input.amount;
  const parsedAmount =
    typeof rawAmount === 'number'
      ? rawAmount
      : rawAmount === ''
        ? NaN
        : Number(rawAmount);

  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    issues.push({field: 'amount', message: 'Enter a valid amount greater than 0.'});
  } else if (parsedAmount > 1_000_000) {
    issues.push({field: 'amount', message: 'Amount cannot exceed $1,000,000.'});
  }

  if (!EXPENSE_CATEGORIES.includes(input.category as ExpenseCategory)) {
    issues.push({field: 'category', message: 'Select a valid expense category.'});
  }

  if (!PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)) {
    issues.push({field: 'paymentMethod', message: 'Select a valid payment method.'});
  }

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!isValidIsoDateOnly(date)) {
    issues.push({field: 'date', message: 'Enter a valid date in YYYY-MM-DD format.'});
  }

  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 240) {
    issues.push({field: 'notes', message: 'Notes must be 240 characters or fewer.'});
  }

  if (issues.length > 0) {
    return {valid: false, issues};
  }

  return {
    valid: true,
    issues: [],
    data: {
      title,
      amount: roundCurrency(parsedAmount),
      category: input.category as ExpenseCategory,
      paymentMethod: input.paymentMethod as PaymentMethod,
      date,
      notes,
      recurring: Boolean(input.recurring),
    },
  };
}

export function createExpenseRecord(
  validData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>,
  id: string,
  nowIso: string,
): Expense {
  return {
    id,
    ...validData,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function parseAndValidateExpenseJson(
  rawJson: string,
  nowIso: string = new Date().toISOString(),
): ValidationResult<Expense[]> {
  const issues: ValidationIssue[] = [];
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      valid: false,
      issues: [
        {
          field: 'json',
          message: err instanceof Error ? `JSON syntax error: ${err.message}` : 'Invalid JSON syntax.',
        },
      ],
    };
  }

  const recordsRaw: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  if (recordsRaw.length === 0) {
    return {
      valid: false,
      issues: [{field: 'json', message: 'JSON array cannot be empty.'}],
    };
  }

  const validRecords: Expense[] = [];
  const seenIds = new Set<string>();

  recordsRaw.forEach((item, index) => {
    const prefix = recordsRaw.length > 1 ? `Item [${index}]` : 'Record';
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      issues.push({field: `[${index}]`, message: `${prefix} must be a JSON object.`});
      return;
    }

    const record = item as Record<string, unknown>;
    const inputCheck = validateExpenseInput({
      title: typeof record.title === 'string' ? record.title : '',
      amount:
        typeof record.amount === 'number' || typeof record.amount === 'string'
          ? record.amount
          : '',
      category: typeof record.category === 'string' ? record.category : '',
      paymentMethod: typeof record.paymentMethod === 'string' ? record.paymentMethod : '',
      date: typeof record.date === 'string' ? record.date : '',
      notes: typeof record.notes === 'string' ? record.notes : '',
      recurring: Boolean(record.recurring),
    });

    if (!inputCheck.valid || !inputCheck.data) {
      inputCheck.issues.forEach((issue) => {
        issues.push({
          field: `[${index}].${issue.field}`,
          message: `${prefix} (${issue.field}): ${issue.message}`,
        });
      });
      return;
    }

    const rawId =
      typeof record.id === 'string' && record.id.trim().length > 0
        ? record.id.trim()
        : `imp-${index + 1}-${Date.parse(nowIso) || 0}`;

    if (seenIds.has(rawId)) {
      issues.push({
        field: `[${index}].id`,
        message: `${prefix} has duplicate id "${rawId}".`,
      });
      return;
    }
    seenIds.add(rawId);

    validRecords.push({
      id: rawId,
      ...inputCheck.data,
      createdAt:
        typeof record.createdAt === 'string' && !Number.isNaN(Date.parse(record.createdAt))
          ? record.createdAt
          : nowIso,
      updatedAt:
        typeof record.updatedAt === 'string' && !Number.isNaN(Date.parse(record.updatedAt))
          ? record.updatedAt
          : nowIso,
    });
  });

  if (issues.length > 0) {
    return {valid: false, issues};
  }

  return {valid: true, issues: [], data: validRecords};
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function filterExpenses(
  expenses: Expense[],
  filters: ExpenseFilterState,
  referenceTodayIso: string = getTodayIsoDate(),
): Expense[] {
  const query = filters.search.trim().toLowerCase();
  const sevenDaysAgoIso = shiftIsoDate(referenceTodayIso, -6);
  const currentMonthPrefix = referenceTodayIso.slice(0, 7);

  return expenses.filter((expense) => {
    if (filters.category !== 'all' && expense.category !== filters.category) {
      return false;
    }
    if (filters.paymentMethod !== 'all' && expense.paymentMethod !== filters.paymentMethod) {
      return false;
    }
    if (filters.dateRange === 'today' && expense.date !== referenceTodayIso) {
      return false;
    }
    if (
      filters.dateRange === '7d' &&
      (expense.date < sevenDaysAgoIso || expense.date > referenceTodayIso)
    ) {
      return false;
    }
    if (filters.dateRange === 'month' && !expense.date.startsWith(currentMonthPrefix)) {
      return false;
    }
    if (query.length > 0) {
      const hay = `${expense.title} ${expense.notes} ${expense.category} ${expense.paymentMethod}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function sortExpenses(expenses: Expense[], sortBy: SortOption): Expense[] {
  const copy = [...expenses];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'date-desc': {
        const dateCmp = b.date.localeCompare(a.date);
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
      }
      case 'date-asc': {
        const dateCmp = a.date.localeCompare(b.date);
        return dateCmp !== 0 ? dateCmp : a.createdAt.localeCompare(b.createdAt);
      }
      case 'amount-desc': {
        const amtCmp = b.amount - a.amount;
        return amtCmp !== 0 ? amtCmp : b.date.localeCompare(a.date);
      }
      case 'amount-asc': {
        const amtCmp = a.amount - b.amount;
        return amtCmp !== 0 ? amtCmp : b.date.localeCompare(a.date);
      }
    }
  });
  return copy;
}

export function calculateExpenseSummary(
  filteredExpenses: Expense[],
  allExpensesForBudget: Expense[],
  monthlyBudget: number,
  referenceTodayIso: string = getTodayIsoDate(),
): ExpenseSummary {
  const totalCents = filteredExpenses.reduce((acc, item) => acc + toCents(item.amount), 0);
  const totalAmount = fromCents(totalCents);
  const transactionCount = filteredExpenses.length;
  const averageAmount =
    transactionCount > 0 ? roundCurrency(totalAmount / transactionCount) : 0;

  let highestExpense: Expense | null = null;
  let recurringCents = 0;

  const categoryTotals = new Map<ExpenseCategory, {cents: number; count: number}>();
  for (const cat of EXPENSE_CATEGORIES) {
    categoryTotals.set(cat, {cents: 0, count: 0});
  }

  for (const item of filteredExpenses) {
    if (!highestExpense || item.amount > highestExpense.amount) {
      highestExpense = item;
    }
    if (item.recurring) {
      recurringCents += toCents(item.amount);
    }
    const current = categoryTotals.get(item.category);
    if (current) {
      current.cents += toCents(item.amount);
      current.count += 1;
    }
  }

  const categoryBreakdown: CategoryBreakdownItem[] = EXPENSE_CATEGORIES.map((category) => {
    const entry = categoryTotals.get(category)!;
    const catTotal = fromCents(entry.cents);
    const percentage = totalCents > 0 ? roundCurrency((entry.cents / totalCents) * 100) : 0;
    return {
      category,
      total: catTotal,
      count: entry.count,
      percentage,
    };
  }).sort((a, b) => b.total - a.total);

  const safeBudget = Number.isFinite(monthlyBudget) && monthlyBudget > 0 ? monthlyBudget : DEFAULT_MONTHLY_BUDGET;
  const currentMonthPrefix = referenceTodayIso.slice(0, 7);
  const currentMonthCents = allExpensesForBudget
    .filter((item) => item.date.startsWith(currentMonthPrefix))
    .reduce((acc, item) => acc + toCents(item.amount), 0);

  const currentMonthSpent = fromCents(currentMonthCents);
  const budgetRemaining = roundCurrency(safeBudget - currentMonthSpent);
  const budgetUsedPercent = roundCurrency((currentMonthSpent / safeBudget) * 100);

  let budgetStatus: BudgetHealthStatus = 'healthy';
  if (budgetUsedPercent >= 100) {
    budgetStatus = 'exceeded';
  } else if (budgetUsedPercent >= 80) {
    budgetStatus = 'approaching';
  }

  const {daysLeftInMonth, safeDailySpend} = calculateSafeDailySpend(
    budgetRemaining,
    referenceTodayIso,
  );

  return {
    totalAmount,
    transactionCount,
    averageAmount,
    highestExpense,
    recurringTotal: fromCents(recurringCents),
    categoryBreakdown,
    budgetLimit: safeBudget,
    budgetRemaining,
    budgetUsedPercent,
    budgetStatus,
    daysLeftInMonth,
    safeDailySpend,
  };
}

export function calculateSafeDailySpend(
  budgetRemaining: number,
  referenceTodayIso: string = getTodayIsoDate(),
): {daysLeftInMonth: number; safeDailySpend: number} {
  const [year, month, day] = referenceTodayIso.split('-').map(Number);
  const totalDaysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const daysLeftInMonth = Math.max(1, totalDaysInMonth - day + 1);
  const safeDailySpend =
    budgetRemaining > 0 ? roundCurrency(budgetRemaining / daysLeftInMonth) : 0;
  return {daysLeftInMonth, safeDailySpend};
}

export function buildDailySpendingSeries(
  expenses: Expense[],
  days: number = 14,
  referenceTodayIso: string = getTodayIsoDate(),
): DailySpendingPoint[] {
  const count = Math.max(1, Math.min(31, days));
  const buckets = new Map<string, {cents: number; count: number}>();
  const orderedDates: string[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const iso = shiftIsoDate(referenceTodayIso, -offset);
    orderedDates.push(iso);
    buckets.set(iso, {cents: 0, count: 0});
  }

  for (const item of expenses) {
    const bucket = buckets.get(item.date);
    if (bucket) {
      bucket.cents += toCents(item.amount);
      bucket.count += 1;
    }
  }

  return orderedDates.map((iso) => {
    const bucket = buckets.get(iso)!;
    return {
      date: iso,
      shortLabel: formatShortDate(iso),
      total: fromCents(bucket.cents),
      count: bucket.count,
    };
  });
}

export type ExpenseAction =
  | {type: 'HYDRATE_SUCCESS'; expenses: Expense[]; monthlyBudget: number; syncedAt: string}
  | {type: 'HYDRATE_ERROR'; error: string}
  | {type: 'ADD_EXPENSE'; expense: Expense; syncedAt: string}
  | {type: 'UPDATE_EXPENSE'; expense: Expense; syncedAt: string}
  | {type: 'DELETE_EXPENSE'; id: string; syncedAt: string}
  | {type: 'REPLACE_ALL'; expenses: Expense[]; syncedAt: string}
  | {type: 'SET_FILTER'; patch: Partial<ExpenseFilterState>}
  | {type: 'RESET_FILTERS'}
  | {type: 'SET_BUDGET'; monthlyBudget: number; syncedAt: string};

export function createInitialTrackerState(): ExpenseTrackerState {
  return {
    expenses: [],
    filters: {...DEFAULT_FILTERS},
    monthlyBudget: DEFAULT_MONTHLY_BUDGET,
    isLoading: true,
    error: null,
    lastSyncedAt: null,
  };
}

export function expensesReducer(
  state: ExpenseTrackerState,
  action: ExpenseAction,
): ExpenseTrackerState {
  switch (action.type) {
    case 'HYDRATE_SUCCESS':
      return {
        ...state,
        expenses: action.expenses,
        monthlyBudget: action.monthlyBudget,
        isLoading: false,
        error: null,
        lastSyncedAt: action.syncedAt,
      };
    case 'HYDRATE_ERROR':
      return {
        ...state,
        isLoading: false,
        error: action.error,
      };
    case 'ADD_EXPENSE':
      return {
        ...state,
        expenses: [action.expense, ...state.expenses],
        error: null,
        lastSyncedAt: action.syncedAt,
      };
    case 'UPDATE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.map((item) =>
          item.id === action.expense.id ? action.expense : item,
        ),
        error: null,
        lastSyncedAt: action.syncedAt,
      };
    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter((item) => item.id !== action.id),
        error: null,
        lastSyncedAt: action.syncedAt,
      };
    case 'REPLACE_ALL':
      return {
        ...state,
        expenses: action.expenses,
        error: null,
        lastSyncedAt: action.syncedAt,
      };
    case 'SET_FILTER':
      return {
        ...state,
        filters: {...state.filters, ...action.patch},
      };
    case 'RESET_FILTERS':
      return {
        ...state,
        filters: {...DEFAULT_FILTERS},
      };
    case 'SET_BUDGET':
      return {
        ...state,
        monthlyBudget: action.monthlyBudget,
        lastSyncedAt: action.syncedAt,
      };
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const fractionDigits = currency === 'JPY' ? 0 : 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

export function formatShortDate(isoDate: string): string {
  if (!isValidIsoDateOnly(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(dt);
}

export function expensesToCsv(expenses: Expense[]): string {
  const header = ['id', 'title', 'amount', 'category', 'paymentMethod', 'date', 'recurring', 'notes'];
  const escapeCell = (val: string | number | boolean) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = expenses.map((e) =>
    [e.id, e.title, e.amount.toFixed(2), e.category, e.paymentMethod, e.date, e.recurring, e.notes]
      .map(escapeCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}
