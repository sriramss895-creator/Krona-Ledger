import {useState} from 'react';
import {CheckCircle2, Play, RotateCcw, XCircle} from 'lucide-react';
import {
  ExpenseAction,
  createInitialTrackerState,
  expensesReducer,
  validateExpenseInput,
} from '../core/expenseEngine';
import {EXPENSE_SCHEMA_FIELDS} from '../data/curriculumContent';
import {EXPENSE_CATEGORIES, ExpenseTrackerState, PAYMENT_METHODS} from '../types/expense';

export function ModelsRulesView() {
  const [testTitle, setTestTitle] = useState('Morning Transit');
  const [testAmount, setTestAmount] = useState('4.75');
  const [testCategory, setTestCategory] = useState<string>(EXPENSE_CATEGORIES[1]);
  const [testPayment, setTestPayment] = useState<string>(PAYMENT_METHODS[3]);
  const [testDate, setTestDate] = useState('2026-12-01');
  const [testRecurring, setTestRecurring] = useState(false);

  const [simState, setSimState] = useState<ExpenseTrackerState>(() =>
    expensesReducer(createInitialTrackerState(), {
      type: 'HYDRATE_SUCCESS',
      expenses: [
        {
          id: 'sim-1',
          title: 'Cloud Storage',
          amount: 19.0,
          category: 'Software & Tools',
          paymentMethod: 'Card',
          date: '2026-12-01',
          notes: 'Seeded simulation state',
          recurring: true,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      monthlyBudget: 1500,
      syncedAt: '2026-12-01T00:00:00.000Z',
    }),
  );
  const [lastAction, setLastAction] = useState<ExpenseAction | null>(null);

  const liveResult = validateExpenseInput({
    title: testTitle,
    amount: testAmount,
    category: testCategory,
    paymentMethod: testPayment,
    date: testDate,
    recurring: testRecurring,
  });

  const dispatchSimulated = (action: ExpenseAction) => {
    setLastAction(action);
    setSimState((prev) => expensesReducer(prev, action));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
          Data Models, Schemas & State Logic Rules
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Strict entity schemas, IndexedDB key/index definitions, immutable reducer transitions, and
          deterministic validation invariants.
        </p>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Expense Entity Schema Specification
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                <th className="px-5 py-3 font-semibold">Field</th>
                <th className="px-5 py-3 font-semibold">TypeScript</th>
                <th className="px-5 py-3 font-semibold">Dart</th>
                <th className="px-5 py-3 font-semibold">IndexedDB Role</th>
                <th className="px-5 py-3 font-semibold">Validation Invariant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {EXPENSE_SCHEMA_FIELDS.map((row) => (
                <tr key={row.field} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.field}
                  </td>
                  <td className="px-5 py-3 font-mono text-teal-800 dark:text-teal-400 whitespace-nowrap">
                    {row.tsType}
                  </td>
                  <td className="px-5 py-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {row.dartType}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {row.indexedDbRole}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{row.validationRule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Clean State Logic Invariants
          </h2>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
            <div className="pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-900 dark:text-slate-100">01. Integer-Cent Totals</p>
              <p className="mt-1 text-xs leading-relaxed">
                All currency aggregations convert decimal amounts into integer cents via{' '}
                <code className="font-mono text-slate-800 dark:text-slate-200">Math.round(amount * 100)</code> before
                summing, preventing IEEE-754 floating-point drift such as{' '}
                <code className="font-mono text-slate-800 dark:text-slate-200">0.1 + 0.2 === 0.30000000000000004</code>.
              </p>
            </div>

            <div className="pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-900 dark:text-slate-100">02. Strict Calendar Verification</p>
              <p className="mt-1 text-xs leading-relaxed">
                Dates must match <code className="font-mono text-slate-800 dark:text-slate-200">YYYY-MM-DD</code> and
                round-trip through UTC calendar components so impossible dates like{' '}
                <code className="font-mono text-slate-800 dark:text-slate-200">2026-02-30</code> are rejected before
                entering state or IndexedDB.
              </p>
            </div>

            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">03. Pure Derived Selectors</p>
              <p className="mt-1 text-xs leading-relaxed">
                Filtered lists, category breakdowns, 14-day velocity buckets, and safe daily spend are never
                duplicated in state. They are computed deterministically from{' '}
                <code className="font-mono text-slate-800 dark:text-slate-200">(expenses, filters, monthlyBudget)</code>.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Interactive Rule Validator Playground
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Modify any input to observe live evaluation by <code className="font-mono">validateExpenseInput</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTestTitle('');
                setTestAmount('-15');
                setTestDate('2026-02-30');
              }}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
            >
              Test Failing Case
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rule-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Title
              </label>
              <input
                id="rule-title"
                type="text"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="rule-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Amount
              </label>
              <input
                id="rule-amount"
                type="text"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="rule-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                ISO Date (YYYY-MM-DD)
              </label>
              <input
                id="rule-date"
                type="text"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="rule-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="rule-category"
                value={testCategory}
                onChange={(e) => setTestCategory(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={testRecurring}
                onChange={(e) => setTestRecurring(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-teal-700"
              />
              <span>Recurring flag</span>
            </label>

            <div className="flex items-center gap-2 text-xs font-semibold">
              {liveResult.valid ? (
                <span className="inline-flex items-center gap-1.5 text-teal-800 dark:text-teal-400">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Schema Passed</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{liveResult.issues.length} Rule Violation(s)</span>
                </span>
              )}
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
            {JSON.stringify(liveResult, null, 2)}
          </pre>
        </section>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Immutable Reducer Transition Simulator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dispatch pure actions into <code className="font-mono">expensesReducer(state, action)</code> and inspect the resulting state snapshot.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                dispatchSimulated({
                  type: 'ADD_EXPENSE',
                  expense: {
                    id: `sim-${simState.expenses.length + 1}`,
                    title: 'Espresso Bar',
                    amount: 5.5,
                    category: 'Food & Dining',
                    paymentMethod: 'Card',
                    date: '2026-12-01',
                    notes: 'Dispatched via simulator',
                    recurring: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  },
                  syncedAt: new Date().toISOString(),
                })
              }
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dispatch ADD_EXPENSE</span>
            </button>
            <button
              type="button"
              onClick={() =>
                dispatchSimulated({
                  type: 'SET_FILTER',
                  patch: {category: simState.filters.category === 'all' ? 'Food & Dining' : 'all'},
                })
              }
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
            >
              Toggle SET_FILTER
            </button>
            <button
              type="button"
              onClick={() =>
                dispatchSimulated({
                  type: 'SET_BUDGET',
                  monthlyBudget: simState.monthlyBudget === 1500 ? 2200 : 1500,
                  syncedAt: new Date().toISOString(),
                })
              }
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
            >
              Dispatch SET_BUDGET
            </button>
            <button
              type="button"
              onClick={() => dispatchSimulated({type: 'RESET_FILTERS'})}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>RESET_FILTERS</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Last Dispatched Action
            </p>
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto max-h-56 leading-relaxed">
              {lastAction
                ? JSON.stringify(lastAction, null, 2)
                : '// Click a dispatch button above to inspect an immutable action'}
            </pre>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Next State Snapshot ({simState.expenses.length} records · budget ${simState.monthlyBudget})
            </p>
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto max-h-56 leading-relaxed">
              {JSON.stringify(
                {
                  recordCount: simState.expenses.length,
                  monthlyBudget: simState.monthlyBudget,
                  filters: simState.filters,
                  latestId: simState.expenses[0]?.id ?? null,
                },
                null,
                2,
              )}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
