export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transit & Fuel',
  'Housing & Utilities',
  'Software & Tools',
  'Health & Wellness',
  'Shopping',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = ['Card', 'Cash', 'Bank Transfer', 'Digital Wallet'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY'] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export type ThemeMode = 'light' | 'dark';

export type DateRangePreset = 'all' | 'today' | '7d' | 'month';

export type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  notes: string;
  recurring: boolean;
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp
}

export interface ExpenseInput {
  title: string;
  amount: string | number;
  category: string;
  paymentMethod: string;
  date: string;
  notes?: string;
  recurring?: boolean;
}

export interface ExpenseFilterState {
  search: string;
  category: 'all' | ExpenseCategory;
  paymentMethod: 'all' | PaymentMethod;
  dateRange: DateRangePreset;
  sortBy: SortOption;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  total: number;
  count: number;
  percentage: number;
}

export interface DailySpendingPoint {
  date: string; // YYYY-MM-DD
  shortLabel: string; // e.g. Dec 01
  total: number;
  count: number;
}

export type BudgetHealthStatus = 'healthy' | 'approaching' | 'exceeded';

export interface ExpenseSummary {
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  highestExpense: Expense | null;
  recurringTotal: number;
  categoryBreakdown: CategoryBreakdownItem[];
  budgetLimit: number;
  budgetRemaining: number;
  budgetUsedPercent: number;
  budgetStatus: BudgetHealthStatus;
  daysLeftInMonth: number;
  safeDailySpend: number;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  issues: ValidationIssue[];
}

export interface ExpenseTrackerState {
  expenses: Expense[];
  filters: ExpenseFilterState;
  monthlyBudget: number;
  isLoading: boolean;
  error: string | null;
  lastSyncedAt: string | null;
}

export type AppTab = 'tracker' | 'storage' | 'models' | 'languages';
