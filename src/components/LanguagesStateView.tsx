import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import {LANGUAGE_COMPARISONS, LanguageKey} from '../data/curriculumContent';

const LANGUAGES: LanguageKey[] = ['typescript', 'javascript', 'dart'];

const MATRIX_ROWS = [
  {
    dimension: 'Immutability Guarantee',
    ts: 'Compile-time readonly & union narrowing',
    js: 'Runtime Object.freeze() + spread cloning',
    dart: 'const constructors + final fields + List.unmodifiable',
  },
  {
    dimension: 'JSON Deserialization',
    ts: 'JSON.parse() + explicit runtime type guards',
    js: 'JSON.parse() + manual field assertions',
    dart: 'dart:convert jsonDecode() + factory Expense.fromJson()',
  },
  {
    dimension: 'Local Persistence Driver',
    ts: 'IndexedDB object store + localStorage prefs',
    js: 'IndexedDB object store + localStorage prefs',
    dart: 'Drift (SQLite) / Isar / Hive + SharedPreferences',
  },
  {
    dimension: 'State Propagation',
    ts: 'useReducer pure transitions + React selectors',
    js: 'Pub/Sub closure store + listener Set',
    dart: 'ChangeNotifier / Riverpod Notifier notifyListeners()',
  },
];

export function LanguagesStateView() {
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageKey>('typescript');
  const [copiedBlock, setCopiedBlock] = useState<'model' | 'state' | null>(null);
  const activeSpec = LANGUAGE_COMPARISONS[selectedLanguage];

  const handleCopy = async (block: 'model' | 'state', code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedBlock(block);
      setTimeout(() => setCopiedBlock((prev) => (prev === block ? null : prev)), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            Languages & State Management Baselines
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Compare how the exact same Expense model, JSON parsing, and reactive state management
            architecture translate across TypeScript, JavaScript, and Dart / Flutter.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Programming language selector"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-xl shrink-0 self-start sm:self-auto"
        >
          {LANGUAGES.map((langKey) => {
            const isActive = selectedLanguage === langKey;
            return (
              <button
                key={langKey}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedLanguage(langKey)}
                className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-75 ${
                  isActive
                    ? 'bg-slate-900 dark:bg-teal-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                {LANGUAGE_COMPARISONS[langKey].label}
              </button>
            );
          })}
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Runtime & Ecosystem</p>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {activeSpec.runtimeRole}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Type & Null Safety</p>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {activeSpec.typeSafety}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            State Management Baseline
          </p>
          <p className="mt-1.5 text-sm font-semibold text-teal-800 dark:text-teal-400">
            {activeSpec.statePatternName}
          </p>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          State Architecture Summary
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
          {activeSpec.statePatternSummary}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              01. Data Model & JSON Serialization
            </h2>
            <button
              type="button"
              onClick={() => handleCopy('model', activeSpec.modelCode)}
              aria-label="Copy data model code"
              className="min-h-[32px] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedBlock === 'model' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto flex-1">
            <code>{activeSpec.modelCode}</code>
          </pre>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              02. State Management & Total Reduction
            </h2>
            <button
              type="button"
              onClick={() => handleCopy('state', activeSpec.stateCode)}
              aria-label="Copy state management code"
              className="min-h-[32px] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedBlock === 'state' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto flex-1">
            <code>{activeSpec.stateCode}</code>
          </pre>
        </section>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Cross-Language Architecture Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                <th className="px-5 py-3 font-semibold">Dimension</th>
                <th className="px-5 py-3 font-semibold">TypeScript</th>
                <th className="px-5 py-3 font-semibold">JavaScript</th>
                <th className="px-5 py-3 font-semibold">Dart 3 / Flutter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.dimension} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.dimension}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.ts}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.js}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.dart}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
