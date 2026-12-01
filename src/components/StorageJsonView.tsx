import {useEffect, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DatabaseZap,
  Download,
  FileJson,
  HardDrive,
  Upload,
} from 'lucide-react';
import {
  expensesToCsv,
  formatCurrency,
  getTodayIsoDate,
  parseAndValidateExpenseJson,
  shiftIsoDate,
} from '../core/expenseEngine';
import {STORAGE_ARCHITECTURE_TIERS} from '../data/curriculumContent';
import {
  IndexedDbQueryResult,
  inspectStorageDiagnostics,
  queryIndexedDbIndex,
} from '../db/localDatabase';
import {CurrencyCode, EXPENSE_CATEGORIES, Expense} from '../types/expense';

interface StorageJsonViewProps {
  expenses: Expense[];
  currency: CurrencyCode;
  onReplaceAll: (records: Expense[]) => Promise<void>;
  onAppendBatch: (records: Expense[]) => Promise<void>;
}

const SAMPLE_INVALID_JSON = `[
  {
    "id": "bad-01",
    "title": "",
    "amount": -42.50,
    "category": "Food & Dining",
    "paymentMethod": "Card",
    "date": "2026-02-30"
  }
]`;

const SAMPLE_VALID_JSON = `[
  {
    "title": "Team Design Workshop Lunch",
    "amount": 38.40,
    "category": "Food & Dining",
    "paymentMethod": "Card",
    "date": "2026-12-01",
    "notes": "Imported via JSON batch processor",
    "recurring": false
  }
]`;

export function StorageJsonView({
  expenses,
  currency,
  onReplaceAll,
  onAppendBatch,
}: StorageJsonViewProps) {
  const diagnostics = inspectStorageDiagnostics(expenses);
  const [jsonInput, setJsonInput] = useState(() => JSON.stringify(expenses, null, 2));
  const [validationFeedback, setValidationFeedback] = useState<{
    status: 'idle' | 'valid' | 'error';
    message: string;
    details: string[];
  }>({status: 'idle', message: '', details: []});

  const [queryIndex, setQueryIndex] = useState<'by_category' | 'by_date'>('by_category');
  const [queryCategory, setQueryCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [querySinceDate, setQuerySinceDate] = useState<string>(() =>
    shiftIsoDate(getTodayIsoDate(), -7),
  );
  const [queryResult, setQueryResult] = useState<IndexedDbQueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);

  useEffect(() => {
    setJsonInput(JSON.stringify(expenses, null, 2));
  }, [expenses]);

  const handleRunIndexQuery = async () => {
    setQueryError(null);
    try {
      const key = queryIndex === 'by_category' ? queryCategory : querySinceDate;
      const result = await queryIndexedDbIndex(queryIndex, key);
      setQueryResult(result);
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : 'IndexedDB query failed.');
    }
  };

  const handleValidateOnly = () => {
    const res = parseAndValidateExpenseJson(jsonInput);
    if (res.valid && res.data) {
      setValidationFeedback({
        status: 'valid',
        message: `Schema valid: ${res.data.length} record(s) ready for IndexedDB persistence.`,
        details: [],
      });
    } else {
      setValidationFeedback({
        status: 'error',
        message: `Schema validation rejected ${res.issues.length} issue(s).`,
        details: res.issues.map((i) => i.message),
      });
    }
  };

  const handleImport = async (mode: 'append' | 'replace') => {
    const res = parseAndValidateExpenseJson(jsonInput);
    if (!res.valid || !res.data) {
      setValidationFeedback({
        status: 'error',
        message: `Cannot persist invalid JSON (${res.issues.length} issue(s)).`,
        details: res.issues.map((i) => i.message),
      });
      return;
    }

    if (mode === 'replace') {
      await onReplaceAll(res.data);
      setValidationFeedback({
        status: 'valid',
        message: `Replaced IndexedDB store with ${res.data.length} validated record(s).`,
        details: [],
      });
    } else {
      const existingIds = new Set(expenses.map((e) => e.id));
      const deduplicated = res.data.map((item, idx) =>
        existingIds.has(item.id) ? {...item, id: `${item.id}-${Date.now()}-${idx}`} : item,
      );
      await onAppendBatch(deduplicated);
      setValidationFeedback({
        status: 'valid',
        message: `Appended ${deduplicated.length} validated record(s) into IndexedDB.`,
        details: [],
      });
    }
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], {type: mimeType});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            Device Storage & JSON Processing
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Inspect live IndexedDB object store records, query B-tree indexes directly, and run
            strict JSON serialization and schema validation.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                JSON.stringify(expenses, null, 2),
                'krona-expenses.json',
                'application/json',
              )
            }
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
          >
            <FileJson className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(expensesToCsv(expenses), 'krona-expenses.csv', 'text/csv;charset=utf-8;')
            }
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <section aria-label="Live storage metrics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <HardDrive className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>IndexedDB Object Store</span>
          </div>
          <p className="mt-2 font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
            {diagnostics.dbName}{' '}
            <span className="text-slate-400 dark:text-slate-500 font-normal">
              v{diagnostics.dbVersion}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Store: <span className="font-mono">{diagnostics.storeName}</span> · {diagnostics.recordCount} records
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Serialized JSON Payload
          </p>
          <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {diagnostics.jsonByteSize.toLocaleString()} bytes
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            UTF-8 payload across {diagnostics.indexes.length} IndexedDB keys/indexes
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            localStorage Preferences
          </p>
          <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {diagnostics.localStorageByteSize.toLocaleString()} bytes
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Stores monthly budget, theme mode, currency, and seed flag
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <DatabaseZap className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                IndexedDB B-Tree Index Query Explorer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Execute a real <code className="font-mono">IDBIndex.getAll(IDBKeyRange)</code> read directly against the local database.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunIndexQuery}
            className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            Run Index Query
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="idb-index-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Index
            </label>
            <select
              id="idb-index-select"
              value={queryIndex}
              onChange={(e) => setQueryIndex(e.target.value as 'by_category' | 'by_date')}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              <option value="by_category">by_category (IDBKeyRange.only)</option>
              <option value="by_date">by_date (IDBKeyRange.lowerBound)</option>
            </select>
          </div>

          {queryIndex === 'by_category' ? (
            <div>
              <label htmlFor="idb-category-key" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category Key
              </label>
              <select
                id="idb-category-key"
                value={queryCategory}
                onChange={(e) => setQueryCategory(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="idb-date-key" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Minimum ISO Date (lowerBound)
              </label>
              <input
                id="idb-date-key"
                type="date"
                value={querySinceDate}
                onChange={(e) => setQuerySinceDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
          )}
        </div>

        {queryError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{queryError}</p>
        )}

        {queryResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-700 dark:text-slate-300">
                index: <strong>{queryResult.indexName}</strong> · key: <strong>{queryResult.keyQuery}</strong>
              </span>
              <span className="font-mono tabular-nums text-teal-800 dark:text-teal-400 font-semibold">
                {queryResult.records.length} match(es) in {queryResult.durationMs} ms
              </span>
            </div>
            {queryResult.records.length > 0 && (
              <div className="text-xs font-mono text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                {queryResult.records.map((r) => (
                  <span key={r.id}>
                    {r.id}: {r.title} ({formatCurrency(r.amount, currency)})
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                JSON Serialization & Schema Validator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit or paste JSON objects below to test deserialization and batch IndexedDB writes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setJsonInput(JSON.stringify(expenses, null, 2));
                  setValidationFeedback({status: 'idle', message: '', details: []});
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
              >
                Load Current DB
              </button>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(SAMPLE_VALID_JSON);
                  setValidationFeedback({status: 'idle', message: '', details: []});
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
              >
                Sample Valid
              </button>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(SAMPLE_INVALID_JSON);
                  setValidationFeedback({status: 'idle', message: '', details: []});
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap"
              >
                Sample Invalid
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="json-editor" className="sr-only">
              Expense JSON Payload
            </label>
            <textarea
              id="json-editor"
              rows={13}
              spellCheck={false}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="w-full p-4 font-mono text-xs leading-relaxed bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {validationFeedback.status !== 'idle' && (
            <div
              role="status"
              className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                validationFeedback.status === 'valid'
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {validationFeedback.status === 'valid' ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
                )}
                <span>{validationFeedback.message}</span>
              </div>
              {validationFeedback.details.length > 0 && (
                <ul className="list-disc pl-6 space-y-0.5 text-red-800 dark:text-red-300">
                  {validationFeedback.details.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleValidateOnly}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Validate JSON
            </button>
            <button
              type="button"
              onClick={() => handleImport('append')}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Append to IndexedDB</span>
            </button>
            <button
              type="button"
              onClick={() => handleImport('replace')}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Replace Database
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              IndexedDB Store Snapshot
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="pb-2 font-medium">Key (id)</th>
                    <th className="pb-2 font-medium">Title</th>
                    <th className="pb-2 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {expenses.slice(0, 8).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-2 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="py-2.5 pr-2 text-slate-900 dark:text-slate-100 font-medium truncate max-w-[160px]">
                        {item.title}
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right whitespace-nowrap">
                        {formatCurrency(item.amount, currency)}
                      </td>
                    </tr>
                  ))}
                  {expenses.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-slate-500 dark:text-slate-400">
                        No records in IndexedDB store.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {expenses.length > 8 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing first 8 of {expenses.length} stored records.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Device Storage Mapping
            </h2>
            <div className="space-y-4">
              {STORAGE_ARCHITECTURE_TIERS.map((tier) => (
                <div
                  key={tier.layer}
                  className="pb-3.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{tier.layer}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Web:</span> {tier.webApi}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Mobile:</span> {tier.mobileEquivalent}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{tier.usedForInApp}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
