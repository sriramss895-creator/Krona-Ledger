import {useState} from 'react';
import {AlertTriangle, CheckCircle2, Database, Edit3, RotateCcw, Trash2} from 'lucide-react';
import {formatCurrency} from '../core/expenseEngine';
import {CurrencyCode, ExpenseCategory, ExpenseSummary} from '../types/expense';

interface BudgetSummaryPanelProps {
  summary: ExpenseSummary;
  currency: CurrencyCode;
  activeCategory: 'all' | ExpenseCategory;
  totalRecordCount: number;
  storageEngine: 'IndexedDB' | 'Memory Fallback';
  lastSyncedAt: string | null;
  onSelectCategoryFilter: (category: 'all' | ExpenseCategory) => void;
  onUpdateBudget: (newBudget: number) => void;
  onRestoreDemo: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

export function BudgetSummaryPanel({
  summary,
  currency,
  activeCategory,
  totalRecordCount,
  storageEngine,
  lastSyncedAt,
  onSelectCategoryFilter,
  onUpdateBudget,
  onRestoreDemo,
  onClearAll,
}: BudgetSummaryPanelProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(summary.budgetLimit));
  const [budgetError, setBudgetError] = useState('');

  const clampedPercent = Math.min(100, Math.max(0, summary.budgetUsedPercent));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedPercent / 100) * circumference;

  const statusMeta = {
    healthy: {
      label: 'Within Budget',
      strokeClass: 'stroke-teal-700 dark:stroke-teal-400',
      textClass: 'text-teal-800 dark:text-teal-300',
      Icon: CheckCircle2,
    },
    approaching: {
      label: 'Approaching Limit',
      strokeClass: 'stroke-amber-600 dark:stroke-amber-400',
      textClass: 'text-amber-700 dark:text-amber-300',
      Icon: AlertTriangle,
    },
    exceeded: {
      label: 'Budget Exceeded',
      strokeClass: 'stroke-red-600 dark:stroke-red-400',
      textClass: 'text-red-700 dark:text-red-400',
      Icon: AlertTriangle,
    },
  }[summary.budgetStatus];

  const StatusIcon = statusMeta.Icon;

  const handleBudgetSave = () => {
    const parsed = Number(budgetDraft);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1_000_000) {
      setBudgetError('Enter a positive amount up to 1,000,000.');
      return;
    }
    setBudgetError('');
    onUpdateBudget(Math.round(parsed * 100) / 100);
    setIsEditingBudget(false);
  };

  return (
    <aside className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Monthly Budget
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Current calendar month utilization
            </p>
          </div>
          {!isEditingBudget && (
            <button
              type="button"
              onClick={() => {
                setBudgetDraft(String(summary.budgetLimit));
                setBudgetError('');
                setIsEditingBudget(true);
              }}
              aria-label="Edit monthly budget"
              className="min-h-[40px] px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}
        </div>

        <div className="mt-5 flex items-center gap-5">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                strokeWidth="8"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`${statusMeta.strokeClass} transition-all duration-300`}
              />
            </svg>
            <span className="absolute font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {Math.round(summary.budgetUsedPercent)}%
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusMeta.textClass}`}>
              <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusMeta.label}</span>
            </div>
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(Math.abs(summary.budgetRemaining), currency)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {summary.budgetRemaining >= 0 ? 'remaining of ' : 'over '}
              {formatCurrency(summary.budgetLimit, currency)} limit
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Safe daily spend ({summary.daysLeftInMonth}d left)
          </span>
          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.safeDailySpend, currency)} / day
          </span>
        </div>

        {isEditingBudget && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label htmlFor="budget-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Monthly Limit ({currency})
            </label>
            <div className="flex items-center gap-2">
              <input
                id="budget-input"
                type="number"
                min="1"
                step="10"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-teal-700"
              />
              <button
                type="button"
                onClick={handleBudgetSave}
                className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg whitespace-nowrap"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingBudget(false)}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
            {budgetError && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{budgetError}</p>}
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Breakdown
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Click to filter
          </span>
        </div>

        <div className="mt-4 space-y-2">
          {summary.categoryBreakdown.map((item) => {
            const isSelected = activeCategory === item.category;
            return (
              <button
                key={item.category}
                type="button"
                onClick={() =>
                  onSelectCategoryFilter(isSelected ? 'all' : item.category)
                }
                aria-pressed={isSelected}
                className={`w-full text-left p-2 -mx-2 rounded-xl transition-colors space-y-1.5 ${
                  isSelected
                    ? 'bg-teal-50/90 dark:bg-teal-950/50'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium truncate ${
                      isSelected
                        ? 'text-teal-800 dark:text-teal-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.category}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                    {formatCurrency(item.total, currency)}{' '}
                    <span className="text-slate-400 dark:text-slate-500">
                      ({item.percentage.toFixed(0)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSelected
                        ? 'bg-teal-600 dark:bg-teal-400'
                        : 'bg-teal-700 dark:bg-teal-500'
                    }`}
                    style={{width: `${Math.min(100, item.percentage)}%`}}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
          <Database className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">Local Database</h2>
        </div>
        <dl className="mt-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Storage Engine</dt>
            <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">{storageEngine}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Persisted Records</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
              {totalRecordCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Last Synced</dt>
            <dd className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {lastSyncedAt
                ? new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : 'Initial'}
            </dd>
          </div>
        </dl>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={onRestoreDemo}
            className="flex-1 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Demo</span>
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[40px] px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear All</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
