import {DEFAULT_MONTHLY_BUDGET, getTodayIsoDate, shiftIsoDate} from '../core/expenseEngine';
import {CurrencyCode, Expense, SUPPORTED_CURRENCIES, ThemeMode} from '../types/expense';

export const DB_NAME = 'krona_expense_db';
export const DB_VERSION = 1;
export const STORE_NAME = 'expenses';
export const INITIALIZED_KEY = 'krona_db_initialized_v1';
export const BUDGET_STORAGE_KEY = 'krona_monthly_budget_v1';
export const THEME_STORAGE_KEY = 'krona_theme_mode_v1';
export const CURRENCY_STORAGE_KEY = 'krona_currency_code_v1';

export function buildSeedExpenses(todayIso: string = getTodayIsoDate()): Expense[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'seed-101',
      title: 'Whole Foods Market',
      amount: 84.6,
      category: 'Food & Dining',
      paymentMethod: 'Card',
      date: todayIso,
      notes: 'Weekly produce, coffee beans, and pantry staples',
      recurring: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-102',
      title: 'Regional Transit Pass',
      amount: 45.0,
      category: 'Transit & Fuel',
      paymentMethod: 'Digital Wallet',
      date: todayIso,
      notes: 'Commuter smartcard reload',
      recurring: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-103',
      title: 'Cloud Storage & Git Pro',
      amount: 19.0,
      category: 'Software & Tools',
      paymentMethod: 'Card',
      date: shiftIsoDate(todayIso, -1),
      notes: 'Monthly developer tooling subscription',
      recurring: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-104',
      title: 'Neighborhood Roasters',
      amount: 12.75,
      category: 'Food & Dining',
      paymentMethod: 'Cash',
      date: shiftIsoDate(todayIso, -2),
      notes: 'Pour-over and croissant',
      recurring: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-105',
      title: 'Fiber Gigabit Internet',
      amount: 79.99,
      category: 'Housing & Utilities',
      paymentMethod: 'Bank Transfer',
      date: shiftIsoDate(todayIso, -4),
      notes: 'Monthly home fiber utility',
      recurring: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-106',
      title: 'City Climbing Gym',
      amount: 68.0,
      category: 'Health & Wellness',
      paymentMethod: 'Card',
      date: shiftIsoDate(todayIso, -6),
      notes: 'Monthly membership renewal',
      recurring: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-107',
      title: 'USB-C Braided Cable Pack',
      amount: 24.5,
      category: 'Shopping',
      paymentMethod: 'Digital Wallet',
      date: shiftIsoDate(todayIso, -9),
      notes: '2m charging cables for travel bag',
      recurring: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {keyPath: 'id'});
        store.createIndex('by_date', 'date', {unique: false});
        store.createIndex('by_category', 'category', {unique: false});
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function readAllFromStore(db: IDBDatabase): Promise<Expense[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as Expense[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Failed to read expenses.'));
  });
}

function writeAllToStore(db: IDBDatabase, expenses: Expense[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const item of expenses) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to persist expenses batch.'));
  });
}

export function loadBudgetPreference(): number {
  try {
    const raw = window.localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!raw) return DEFAULT_MONTHLY_BUDGET;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MONTHLY_BUDGET;
  } catch {
    return DEFAULT_MONTHLY_BUDGET;
  }
}

export function saveBudgetPreference(monthlyBudget: number): void {
  try {
    window.localStorage.setItem(BUDGET_STORAGE_KEY, String(monthlyBudget));
  } catch {
    // Ignore storage quota exceptions cleanly
  }
}

export function loadThemePreference(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage exceptions
  }
}

export function loadCurrencyPreference(): CurrencyCode {
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return SUPPORTED_CURRENCIES.includes(raw as CurrencyCode) ? (raw as CurrencyCode) : 'USD';
  } catch {
    return 'USD';
  }
}

export function saveCurrencyPreference(currency: CurrencyCode): void {
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    // Ignore storage exceptions
  }
}

export async function initializeAndLoadExpenses(): Promise<{
  expenses: Expense[];
  monthlyBudget: number;
  storageEngine: 'IndexedDB' | 'Memory Fallback';
}> {
  const monthlyBudget = loadBudgetPreference();

  try {
    const db = await openDatabase();
    const existing = await readAllFromStore(db);
    const alreadyInitialized = window.localStorage.getItem(INITIALIZED_KEY) === 'true';

    if (!alreadyInitialized && existing.length === 0) {
      const seeded = buildSeedExpenses();
      await writeAllToStore(db, seeded);
      window.localStorage.setItem(INITIALIZED_KEY, 'true');
      db.close();
      return {expenses: seeded, monthlyBudget, storageEngine: 'IndexedDB'};
    }

    if (!alreadyInitialized) {
      window.localStorage.setItem(INITIALIZED_KEY, 'true');
    }

    db.close();
    return {expenses: existing, monthlyBudget, storageEngine: 'IndexedDB'};
  } catch {
    return {
      expenses: buildSeedExpenses(),
      monthlyBudget,
      storageEngine: 'Memory Fallback',
    };
  }
}

export async function putExpenseRecord(expense: Expense): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(expense);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save expense.'));
  });
  db.close();
}

export async function deleteExpenseRecord(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete expense.'));
  });
  db.close();
}

export async function replaceAllExpenseRecords(expenses: Expense[]): Promise<void> {
  const db = await openDatabase();
  await writeAllToStore(db, expenses);
  window.localStorage.setItem(INITIALIZED_KEY, 'true');
  db.close();
}

export interface StorageDiagnostics {
  dbName: string;
  storeName: string;
  dbVersion: number;
  recordCount: number;
  jsonByteSize: number;
  localStorageByteSize: number;
  indexes: string[];
}

export function inspectStorageDiagnostics(expenses: Expense[]): StorageDiagnostics {
  const serialized = JSON.stringify(expenses);
  const jsonByteSize = new Blob([serialized]).size;

  let localStorageByteSize = 0;
  try {
    const budgetRaw = window.localStorage.getItem(BUDGET_STORAGE_KEY) ?? '';
    const initRaw = window.localStorage.getItem(INITIALIZED_KEY) ?? '';
    const themeRaw = window.localStorage.getItem(THEME_STORAGE_KEY) ?? '';
    const currencyRaw = window.localStorage.getItem(CURRENCY_STORAGE_KEY) ?? '';
    localStorageByteSize = new Blob([
      BUDGET_STORAGE_KEY +
        budgetRaw +
        INITIALIZED_KEY +
        initRaw +
        THEME_STORAGE_KEY +
        themeRaw +
        CURRENCY_STORAGE_KEY +
        currencyRaw,
    ]).size;
  } catch {
    localStorageByteSize = 0;
  }

  return {
    dbName: DB_NAME,
    storeName: STORE_NAME,
    dbVersion: DB_VERSION,
    recordCount: expenses.length,
    jsonByteSize,
    localStorageByteSize,
    indexes: ['id (primary keyPath)', 'by_date (non-unique)', 'by_category (non-unique)'],
  };
}

export interface IndexedDbQueryResult {
  indexName: 'by_category' | 'by_date';
  keyQuery: string;
  durationMs: number;
  records: Expense[];
}

export async function queryIndexedDbIndex(
  indexName: 'by_category' | 'by_date',
  keyQuery: string,
): Promise<IndexedDbQueryResult> {
  const start = performance.now();
  const db = await openDatabase();

  const records = await new Promise<Expense[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index(indexName);
    const range =
      indexName === 'by_date'
        ? IDBKeyRange.lowerBound(keyQuery)
        : IDBKeyRange.only(keyQuery);
    const req = index.getAll(range);
    req.onsuccess = () => resolve((req.result as Expense[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Index query failed.'));
  });

  db.close();
  const durationMs = Math.round((performance.now() - start) * 100) / 100;
  return {indexName, keyQuery, durationMs, records};
}
