export type LanguageKey = 'typescript' | 'javascript' | 'dart';

export interface LanguageComparison {
  key: LanguageKey;
  label: string;
  runtimeRole: string;
  typeSafety: string;
  statePatternName: string;
  statePatternSummary: string;
  modelCode: string;
  stateCode: string;
}

export const LANGUAGE_COMPARISONS: Record<LanguageKey, LanguageComparison> = {
  typescript: {
    key: 'typescript',
    label: 'TypeScript',
    runtimeRole: 'Web & React / Node.js with compile-time structural typing',
    typeSafety: 'Static structural types + discriminated union actions',
    statePatternName: 'Pure Reducer + React useReducer',
    statePatternSummary:
      'All state transitions live in a pure, testable reducer function. Actions are discriminated unions, preventing impossible states.',
    modelCode: `export type ExpenseCategory =
  | 'Food & Dining'
  | 'Transit & Fuel'
  | 'Housing & Utilities'
  | 'Software & Tools';

export interface Expense {
  readonly id: string;
  readonly title: string;
  readonly amount: number;
  readonly category: ExpenseCategory;
  readonly date: string; // YYYY-MM-DD
  readonly recurring: boolean;
}

export function fromJson(raw: unknown): Expense {
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string' || Number(obj.amount) <= 0) {
    throw new Error('Invalid expense payload');
  }
  return {
    id: String(obj.id),
    title: obj.title.trim(),
    amount: Math.round(Number(obj.amount) * 100) / 100,
    category: obj.category as ExpenseCategory,
    date: String(obj.date),
    recurring: Boolean(obj.recurring),
  };
}`,
    stateCode: `export type ExpenseAction =
  | { type: 'ADD_EXPENSE'; expense: Expense }
  | { type: 'DELETE_EXPENSE'; id: string }
  | { type: 'SET_CATEGORY'; category: 'all' | ExpenseCategory };

export function expensesReducer(
  state: TrackerState,
  action: ExpenseAction
): TrackerState {
  switch (action.type) {
    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.expense, ...state.expenses] };
    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter((e) => e.id !== action.id),
      };
    case 'SET_CATEGORY':
      return { ...state, activeCategory: action.category };
  }
}`,
  },
  javascript: {
    key: 'javascript',
    label: 'JavaScript (ES2023)',
    runtimeRole: 'Dynamic browser & server runtime with zero build step',
    typeSafety: 'Dynamic runtime validation (manual guards required)',
    statePatternName: 'Observer Store (Pub/Sub)',
    statePatternSummary:
      'A lightweight store encapsulates state in a closure, notifies subscribers on immutable updates, and exposes pure selector helpers.',
    modelCode: `export function createExpense({ id, title, amount, category, date, recurring = false }) {
  const numericAmount = Number(amount);
  if (!title || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new TypeError('Expense requires a title and positive amount');
  }

  return Object.freeze({
    id: String(id),
    title: title.trim(),
    amount: Math.round(numericAmount * 100) / 100,
    category,
    date,
    recurring: Boolean(recurring),
  });
}

export function parseExpenseList(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('Expected JSON array of expenses');
  }
  return parsed.map(createExpense);
}`,
    stateCode: `export function createExpenseStore(initialExpenses = []) {
  let state = { expenses: initialExpenses, activeCategory: 'all' };
  const listeners = new Set();

  const notify = () => listeners.forEach((fn) => fn(state));

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    addExpense(expense) {
      state = { ...state, expenses: [expense, ...state.expenses] };
      notify();
    },
    getFilteredTotal() {
      return state.expenses
        .filter((e) => state.activeCategory === 'all' || e.category === state.activeCategory)
        .reduce((cents, e) => cents + Math.round(e.amount * 100), 0) / 100;
    },
  };
}`,
  },
  dart: {
    key: 'dart',
    label: 'Dart 3 / Flutter',
    runtimeRole: 'Sound null-safe mobile & multi-platform UI runtime',
    typeSafety: 'Sound null safety + sealed classes / pattern matching',
    statePatternName: 'ChangeNotifier / Riverpod Notifier',
    statePatternSummary:
      'Flutter separates immutable data models (with factory fromJson / toJson) from a ChangeNotifier or Riverpod StateNotifier that calls notifyListeners().',
    modelCode: `enum ExpenseCategory {
  foodDining('Food & Dining'),
  transitFuel('Transit & Fuel'),
  housingUtilities('Housing & Utilities'),
  softwareTools('Software & Tools');

  const ExpenseCategory(this.label);
  final String label;
}

class Expense {
  final String id;
  final String title;
  final double amount;
  final ExpenseCategory category;
  final DateTime date;
  final bool recurring;

  const Expense({
    required this.id,
    required this.title,
    required this.amount,
    required this.category,
    required this.date,
    this.recurring = false,
  });

  factory Expense.fromJson(Map<String, dynamic> json) => Expense(
        id: json['id'] as String,
        title: (json['title'] as String).trim(),
        amount: (json['amount'] as num).toDouble(),
        category: ExpenseCategory.values.firstWhere(
          (c) => c.label == json['category'],
        ),
        date: DateTime.parse(json['date'] as String),
        recurring: json['recurring'] as bool? ?? false,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'amount': amount,
        'category': category.label,
        'date': date.toIso8601String().split('T').first,
        'recurring': recurring,
      };
}`,
    stateCode: `class ExpenseController extends ChangeNotifier {
  final List<Expense> _expenses = [];
  ExpenseCategory? _selectedCategory;

  List<Expense> get visibleExpenses => _selectedCategory == null
      ? List.unmodifiable(_expenses)
      : _expenses.where((e) => e.category == _selectedCategory).toList();

  double get filteredTotal =>
      visibleExpenses.fold<int>(
        0,
        (cents, e) => cents + (e.amount * 100).round(),
      ) / 100;

  void addExpense(Expense item) {
    _expenses.insert(0, item);
    notifyListeners();
  }

  void setCategoryFilter(ExpenseCategory? category) {
    _selectedCategory = category;
    notifyListeners();
  }
}`,
  },
};

export interface SchemaFieldSpec {
  field: string;
  tsType: string;
  dartType: string;
  indexedDbRole: string;
  validationRule: string;
}

export const EXPENSE_SCHEMA_FIELDS: SchemaFieldSpec[] = [
  {
    field: 'id',
    tsType: 'string',
    dartType: 'String',
    indexedDbRole: 'Primary keyPath (unique)',
    validationRule: 'Non-empty UUID or deterministic string ID',
  },
  {
    field: 'title',
    tsType: 'string',
    dartType: 'String',
    indexedDbRole: 'Stored value property',
    validationRule: 'Trimmed length between 1 and 80 characters',
  },
  {
    field: 'amount',
    tsType: 'number',
    dartType: 'double (cents math)',
    indexedDbRole: 'Stored value property',
    validationRule: 'Finite > 0 and <= 1,000,000; rounded to 2 decimals',
  },
  {
    field: 'category',
    tsType: 'ExpenseCategory',
    dartType: 'ExpenseCategory enum',
    indexedDbRole: 'Index: by_category',
    validationRule: 'Strict membership in 6 allowed category literals',
  },
  {
    field: 'paymentMethod',
    tsType: 'PaymentMethod',
    dartType: 'PaymentMethod enum',
    indexedDbRole: 'Stored value property',
    validationRule: 'Card | Cash | Bank Transfer | Digital Wallet',
  },
  {
    field: 'date',
    tsType: 'string (YYYY-MM-DD)',
    dartType: 'DateTime (ISO date)',
    indexedDbRole: 'Index: by_date',
    validationRule: 'Valid Gregorian calendar date (rejects e.g. Feb 30)',
  },
  {
    field: 'recurring',
    tsType: 'boolean',
    dartType: 'bool',
    indexedDbRole: 'Stored value property',
    validationRule: 'Coerced boolean flag for subscription totals',
  },
  {
    field: 'notes',
    tsType: 'string',
    dartType: 'String',
    indexedDbRole: 'Stored value property',
    validationRule: 'Optional trimmed text <= 240 characters',
  },
];

export interface StorageTierComparison {
  layer: string;
  webApi: string;
  mobileEquivalent: string;
  structure: string;
  usedForInApp: string;
}

export const STORAGE_ARCHITECTURE_TIERS: StorageTierComparison[] = [
  {
    layer: 'Key-Value Preferences',
    webApi: 'window.localStorage',
    mobileEquivalent: 'SharedPreferences (Flutter) / NSUserDefaults / DataStore',
    structure: 'Synchronous UTF-16 string map (~5 MB limit)',
    usedForInApp: 'Monthly budget target & initialization flag',
  },
  {
    layer: 'Structured Local Database',
    webApi: 'IndexedDB (krona_expense_db)',
    mobileEquivalent: 'SQLite (sqflite / Drift) or Hive / Isar',
    structure: 'Asynchronous transactional B-tree object store with indexes',
    usedForInApp: 'Expense records indexed by id, date, and category',
  },
  {
    layer: 'Interchange & Backup',
    webApi: 'JSON / CSV Blob serialization',
    mobileEquivalent: 'dart:convert jsonEncode / jsonDecode + File I/O',
    structure: 'UTF-8 schema-validated text payload',
    usedForInApp: 'Batch JSON import/export, validation, and CSV download',
  },
];
