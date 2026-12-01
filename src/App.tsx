import {useEffect, useMemo, useReducer, useState} from 'react';
import {Moon, Sun} from 'lucide-react';
import {ExpenseFormSheet} from './components/ExpenseFormSheet';
import {ExpenseLedgerView} from './components/ExpenseLedgerView';
import {LanguagesStateView} from './components/LanguagesStateView';
import {MobileBottomNav} from './components/MobileBottomNav';
import {ModelsRulesView} from './components/ModelsRulesView';
import {StorageJsonView} from './components/StorageJsonView';
import {TopBar} from './components/TopBar';
import {
  calculateExpenseSummary,
  createExpenseRecord,
  createInitialTrackerState,
  expensesReducer,
  filterExpenses,
  sortExpenses,
} from './core/expenseEngine';
import {
  buildSeedExpenses,
  deleteExpenseRecord,
  initializeAndLoadExpenses,
  loadCurrencyPreference,
  loadThemePreference,
  putExpenseRecord,
  replaceAllExpenseRecords,
  saveBudgetPreference,
  saveCurrencyPreference,
  saveThemePreference,
} from './db/localDatabase';
import {
  AppTab,
  CurrencyCode,
  Expense,
  ExpenseFilterState,
  SUPPORTED_CURRENCIES,
  ThemeMode,
} from './types/expense';

export default function App() {
  const [state, dispatch] = useReducer(expensesReducer, undefined, createInitialTrackerState);
  const [activeTab, setActiveTab] = useState<AppTab>('tracker');
  const [storageEngine, setStorageEngine] = useState<'IndexedDB' | 'Memory Fallback'>('IndexedDB');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemePreference());
  const [currency, setCurrency] = useState<CurrencyCode>(() => loadCurrencyPreference());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    saveCurrencyPreference(currency);
  }, [currency]);

  useEffect(() => {
    let cancelled = false;
    initializeAndLoadExpenses()
      .then(({expenses, monthlyBudget, storageEngine: engine}) => {
        if (cancelled) return;
        setStorageEngine(engine);
        dispatch({
          type: 'HYDRATE_SUCCESS',
          expenses,
          monthlyBudget,
          syncedAt: new Date().toISOString(),
        });
      })
      .catch((err) => {
        if (cancelled) return;
        dispatch({
          type: 'HYDRATE_ERROR',
          error: err instanceof Error ? err.message : 'Unable to load local expense storage.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleExpenses = useMemo(() => {
    const filtered = filterExpenses(state.expenses, state.filters);
    return sortExpenses(filtered, state.filters.sortBy);
  }, [state.expenses, state.filters]);

  const summary = useMemo(
    () => calculateExpenseSummary(visibleExpenses, state.expenses, state.monthlyBudget),
    [visibleExpenses, state.expenses, state.monthlyBudget],
  );

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  };

  const handleDuplicateExpense = async (expense: Expense) => {
    const nowIso = new Date().toISOString();
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `exp-${crypto.randomUUID().slice(0, 8)}`
        : `exp-${Date.now()}`;
    const copy: Expense = {
      ...expense,
      id,
      title: `${expense.title} (Copy)`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    try {
      await putExpenseRecord(copy);
    } catch {
      // Fallback
    }
    dispatch({type: 'ADD_EXPENSE', expense: copy, syncedAt: nowIso});
  };

  const handleSaveExpense = async (
    validData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    const nowIso = new Date().toISOString();
    if (existingId && editingExpense) {
      const updated: Expense = {
        ...editingExpense,
        ...validData,
        updatedAt: nowIso,
      };
      try {
        await putExpenseRecord(updated);
      } catch {
        // Keep in-memory state consistent if storage fails
      }
      dispatch({type: 'UPDATE_EXPENSE', expense: updated, syncedAt: nowIso});
      return;
    }

    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `exp-${crypto.randomUUID().slice(0, 8)}`
        : `exp-${Date.now()}`;
    const created = createExpenseRecord(validData, id, nowIso);
    try {
      await putExpenseRecord(created);
    } catch {
      // Keep in-memory state consistent if storage fails
    }
    dispatch({type: 'ADD_EXPENSE', expense: created, syncedAt: nowIso});
  };

  const handleDeleteExpense = async (id: string) => {
    const nowIso = new Date().toISOString();
    try {
      await deleteExpenseRecord(id);
    } catch {
      // Ignore fallback storage errors
    }
    dispatch({type: 'DELETE_EXPENSE', id, syncedAt: nowIso});
  };

  const handleUpdateBudget = (newBudget: number) => {
    saveBudgetPreference(newBudget);
    dispatch({type: 'SET_BUDGET', monthlyBudget: newBudget, syncedAt: new Date().toISOString()});
  };

  const handleRestoreDemo = async () => {
    const seeded = buildSeedExpenses();
    try {
      await replaceAllExpenseRecords(seeded);
    } catch {
      // Fallback
    }
    dispatch({
      type: 'REPLACE_ALL',
      expenses: seeded,
      syncedAt: new Date().toISOString(),
    });
  };

  const handleClearAll = async () => {
    try {
      await replaceAllExpenseRecords([]);
    } catch {
      // Fallback
    }
    dispatch({
      type: 'REPLACE_ALL',
      expenses: [],
      syncedAt: new Date().toISOString(),
    });
  };

  const handleReplaceAll = async (records: Expense[]) => {
    try {
      await replaceAllExpenseRecords(records);
    } catch {
      // Fallback
    }
    dispatch({
      type: 'REPLACE_ALL',
      expenses: records,
      syncedAt: new Date().toISOString(),
    });
  };

  const handleAppendBatch = async (records: Expense[]) => {
    const merged = [...records, ...state.expenses];
    try {
      await replaceAllExpenseRecords(merged);
    } catch {
      // Fallback
    }
    dispatch({
      type: 'REPLACE_ALL',
      expenses: merged,
      syncedAt: new Date().toISOString(),
    });
  };

  const handleUpdateFilters = (patch: Partial<ExpenseFilterState>) => {
    dispatch({type: 'SET_FILTER', patch});
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-150">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAddExpense={handleOpenAdd}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {activeTab === 'tracker'
                ? 'Expense Tracker'
                : activeTab === 'storage'
                  ? 'Storage & JSON'
                  : activeTab === 'models'
                    ? 'Models & Rules'
                    : 'Languages & State'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="currency-selector" className="sr-only">
              Display currency
            </label>
            <select
              id="currency-selector"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[36px] px-2.5 py-1 text-xs font-mono font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-700"
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Theme mode"
              className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>

        {state.error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-800 dark:text-red-200"
          >
            {state.error}
          </div>
        )}

        {activeTab === 'tracker' && (
          <ExpenseLedgerView
            expenses={visibleExpenses}
            allExpenses={state.expenses}
            totalRecordCount={state.expenses.length}
            filters={state.filters}
            summary={summary}
            currency={currency}
            isLoading={state.isLoading}
            storageEngine={storageEngine}
            lastSyncedAt={state.lastSyncedAt}
            onUpdateFilters={handleUpdateFilters}
            onResetFilters={() => dispatch({type: 'RESET_FILTERS'})}
            onEditExpense={handleOpenEdit}
            onDuplicateExpense={handleDuplicateExpense}
            onDeleteExpense={handleDeleteExpense}
            onOpenAddExpense={handleOpenAdd}
            onUpdateBudget={handleUpdateBudget}
            onRestoreDemo={handleRestoreDemo}
            onClearAll={handleClearAll}
          />
        )}

        {activeTab === 'storage' && (
          <StorageJsonView
            expenses={state.expenses}
            currency={currency}
            onReplaceAll={handleReplaceAll}
            onAppendBatch={handleAppendBatch}
          />
        )}

        {activeTab === 'models' && <ModelsRulesView />}

        {activeTab === 'languages' && <LanguagesStateView />}
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <ExpenseFormSheet
        isOpen={isFormOpen}
        editingExpense={editingExpense}
        currency={currency}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveExpense}
      />
    </div>
  );
}
