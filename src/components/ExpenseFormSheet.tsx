import {useEffect, useState, FormEvent} from 'react';
import {X} from 'lucide-react';
import {motion} from 'motion/react';
import {getTodayIsoDate, validateExpenseInput} from '../core/expenseEngine';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseInput,
  PAYMENT_METHODS,
  ValidationIssue,
} from '../types/expense';

interface ExpenseFormSheetProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (
    data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}

export function ExpenseFormSheet({
  isOpen,
  editingExpense,
  currency,
  onClose,
  onSave,
}: ExpenseFormSheetProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [date, setDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(editingExpense.amount.toFixed(2));
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setDate(editingExpense.date);
      setNotes(editingExpense.notes);
      setRecurring(editingExpense.recurring);
    } else {
      setTitle('');
      setAmount('');
      setCategory(EXPENSE_CATEGORIES[0]);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setDate(getTodayIsoDate());
      setNotes('');
      setRecurring(false);
    }
    setIssues([]);
  }, [isOpen, editingExpense]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getFieldError = (field: string) =>
    issues.find((issue) => issue.field === field)?.message;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: ExpenseInput = {
      title,
      amount,
      category,
      paymentMethod,
      date,
      notes,
      recurring,
    };

    const validation = validateExpenseInput(payload);
    if (!validation.valid || !validation.data) {
      setIssues(validation.issues);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(validation.data, editingExpense?.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{opacity: 0, y: 16}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-sheet-title"
        className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />

        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2 id="expense-sheet-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {editingExpense ? 'Edit Expense' : 'New Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense form"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="expense-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Title
            </label>
            <input
              id="expense-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Specialty Coffee or Transit Pass"
              className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 ${
                getFieldError('title')
                  ? 'border-red-600 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            />
            {getFieldError('title') && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{getFieldError('title')}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="expense-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Amount ({currency})
              </label>
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 ${
                  getFieldError('amount')
                    ? 'border-red-600 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {getFieldError('amount') && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{getFieldError('amount')}</p>
              )}
            </div>

            <div>
              <label htmlFor="expense-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 ${
                  getFieldError('date')
                    ? 'border-red-600 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {getFieldError('date') && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{getFieldError('date')}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="expense-category" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="expense-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="expense-payment" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Method
              </label>
              <select
                id="expense-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="expense-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receipt memo or merchant details"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
            {getFieldError('notes') && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{getFieldError('notes')}</p>
            )}
          </div>

          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-teal-700 focus:ring-teal-700"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300">Mark as recurring monthly expense</span>
          </label>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {isSubmitting
                ? 'Saving...'
                : editingExpense
                  ? 'Update Expense'
                  : 'Save Expense'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
