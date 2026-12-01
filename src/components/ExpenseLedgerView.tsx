import {useMemo, useState} from 'react';
import {
  Car,
  Coffee,
  Copy,
  HeartPulse,
  Home,
  Laptop,
  Pencil,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  buildDailySpendingSeries,
  formatCurrency,
  formatShortDate,
} from '../core/expenseEngine';
import {
  CurrencyCode,
  DateRangePreset,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFilterState,
  ExpenseSummary,
  PAYMENT_METHODS,
  SortOption,
} from '../types/expense';
import {BudgetSummaryPanel} from './BudgetSummaryPanel';
import {SpendingTrendChart} from './SpendingTrendChart';

interface ExpenseLedgerViewProps {
  expenses: Expense[];
  allExpenses: Expense[];
  totalRecordCount: number;
  filters: ExpenseFilterState;
  summary: ExpenseSummary;
  currency: CurrencyCode;
  isLoading: boolean;
  storageEngine: 'IndexedDB' | 'Memory Fallback';
  lastSyncedAt: string | null;
  onUpdateFilters: (patch: Partial<ExpenseFilterState>) => void;
  onResetFilters: () => void;
  onEditExpense: (expense: Expense) => void;
  onDuplicateExpense: (expense: Expense) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onOpenAddExpense: () => void;
  onUpdateBudget: (newBudget: number) => void;
  onRestoreDemo: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

const CATEGORY_ICON_MAP: Record<ExpenseCategory, typeof Coffee> = {
  'Food & Dining': Coffee,
  'Transit & Fuel': Car,
  'Housing & Utilities': Home,
  'Software & Tools': Laptop,
  'Health & Wellness': HeartPulse,
  Shopping: ShoppingBag,
};

const DATE_PRESETS: {value: DateRangePreset; label: string}[] = [
  {value: 'all', label: 'All Dates'},
  {value: 'today', label: 'Today'},
  {value: '7d', label: 'Last 7 Days'},
  {value: 'month', label: 'This Month'},
];

export function ExpenseLedgerView({
  expenses,
  allExpenses,
  totalRecordCount,
  filters,
  summary,
  currency,
  isLoading,
  storageEngine,
  lastSyncedAt,
  onUpdateFilters,
  onResetFilters,
  onEditExpense,
  onDuplicateExpense,
  onDeleteExpense,
  onOpenAddExpense,
  onUpdateBudget,
  onRestoreDemo,
  onClearAll,
}: ExpenseLedgerViewProps) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const dailySeries = useMemo(
    () => buildDailySpendingSeries(allExpenses, 14),
    [allExpenses],
  );

  const displayedExpenses = useMemo(
    () => (selectedDay ? expenses.filter((e) => e.date === selectedDay) : expenses),
    [expenses, selectedDay],
  );

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.category !== 'all' ||
    filters.paymentMethod !== 'all' ||
    filters.dateRange !== 'all' ||
    selectedDay !== null;

  const handleResetAll = () => {
    setSelectedDay(null);
    onResetFilters();
  };

  return (
    <div className="space-y-6">
      <section aria-label="Expense metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Filtered Total</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.totalAmount, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Across {summary.transactionCount} matching entries
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Expense</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.averageAmount, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {summary.highestExpense
              ? `Peak: ${formatCurrency(summary.highestExpense.amount, currency)}`
              : 'No transactions'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Recurring Spend</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.recurringTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Monthly fixed items</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Budget Remaining</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              summary.budgetRemaining < 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-teal-800 dark:text-teal-400'
            }`}
          >
            {summary.budgetRemaining < 0 ? '-' : ''}
            {formatCurrency(Math.abs(summary.budgetRemaining), currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Of {formatCurrency(summary.budgetLimit, currency)} monthly limit
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <SpendingTrendChart
            series={dailySeries}
            currency={currency}
            selectedDate={selectedDay}
            onSelectDate={setSelectedDay}
          />

          <section
            aria-label="Expense filters"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <label htmlFor="expense-search" className="sr-only">
                  Search expenses
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="expense-search"
                  type="search"
                  value={filters.search}
                  onChange={(e) => onUpdateFilters({search: e.target.value})}
                  placeholder="Search merchant, notes, or category..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="filter-payment" className="sr-only">
                  Payment method filter
                </label>
                <select
                  id="filter-payment"
                  value={filters.paymentMethod}
                  onChange={(e) =>
                    onUpdateFilters({
                      paymentMethod: e.target.value as ExpenseFilterState['paymentMethod'],
                    })
                  }
                  className="min-h-[44px] px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-teal-700"
                >
                  <option value="all">All Payments</option>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <label htmlFor="sort-expenses" className="sr-only">
                  Sort expenses
                </label>
                <select
                  id="sort-expenses"
                  value={filters.sortBy}
                  onChange={(e) =>
                    onUpdateFilters({sortBy: e.target.value as SortOption})
                  }
                  className="min-h-[44px] px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-teal-700"
                >
                  <option value="date-desc">Newest First</option>
                  <option value="date-asc">Oldest First</option>
                  <option value="amount-desc">Highest Amount</option>
                  <option value="amount-asc">Lowest Amount</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full">
                {DATE_PRESETS.map((preset) => {
                  const active = filters.dateRange === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onUpdateFilters({dateRange: preset.value})}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onUpdateFilters({category: 'all'})}
                className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  filters.category === 'all'
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                All Categories
              </button>
              {EXPENSE_CATEGORIES.map((category) => {
                const active = filters.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onUpdateFilters({category})}
                    className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-slate-900 dark:bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-label="Expense transactions"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Expense Ledger
                {selectedDay ? ` · ${formatShortDate(selectedDay)}` : ''}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {displayedExpenses.length} of {totalRecordCount} records
              </span>
            </div>

            {isLoading ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 p-5 space-y-4">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-4 pt-2 animate-pulse">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                      <div className="space-y-2">
                        <div className="h-4 w-40 bg-slate-100 dark:bg-slate-800 rounded" />
                        <div className="h-3 w-56 bg-slate-100 dark:bg-slate-800 rounded" />
                      </div>
                    </div>
                    <div className="h-5 w-16 bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                ))}
              </div>
            ) : displayedExpenses.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-3">
                <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {totalRecordCount === 0
                    ? 'Your local ledger is empty'
                    : 'No expenses match these filters'}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {totalRecordCount === 0
                    ? 'Add your first expense to store it in your browser IndexedDB database, or restore the sample dataset.'
                    : 'Try clearing your search query, changing the date range, or switching category filters.'}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  {totalRecordCount === 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={onOpenAddExpense}
                        className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors"
                      >
                        Add First Expense
                      </button>
                      <button
                        type="button"
                        onClick={onRestoreDemo}
                        className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        Restore Demo Data
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 rounded-lg transition-colors"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedExpenses.map((expense) => {
                  const Icon = CATEGORY_ICON_MAP[expense.category];
                  return (
                    <li
                      key={expense.id}
                      className="px-4 sm:px-5 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {expense.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{expense.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatShortDate(expense.date)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{expense.paymentMethod}</span>
                            {expense.recurring && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-teal-800 dark:text-teal-400 font-medium">
                                  Recurring
                                </span>
                              </>
                            )}
                          </p>
                          {expense.notes && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                              {expense.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
                        <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 mr-1">
                          {formatCurrency(expense.amount, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDuplicateExpense(expense)}
                          aria-label={`Duplicate ${expense.title}`}
                          className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditExpense(expense)}
                          aria-label={`Edit ${expense.title}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(expense.id)}
                          aria-label={`Delete ${expense.title}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-4">
          <BudgetSummaryPanel
            summary={summary}
            currency={currency}
            activeCategory={filters.category}
            totalRecordCount={totalRecordCount}
            storageEngine={storageEngine}
            lastSyncedAt={lastSyncedAt}
            onSelectCategoryFilter={(cat) => onUpdateFilters({category: cat})}
            onUpdateBudget={onUpdateBudget}
            onRestoreDemo={onRestoreDemo}
            onClearAll={onClearAll}
          />
        </div>
      </div>
    </div>
  );
}
