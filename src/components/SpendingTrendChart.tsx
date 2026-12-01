import {useState} from 'react';
import {formatCurrency} from '../core/expenseEngine';
import {CurrencyCode, DailySpendingPoint} from '../types/expense';

interface SpendingTrendChartProps {
  series: DailySpendingPoint[];
  currency: CurrencyCode;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

export function SpendingTrendChart({
  series,
  currency,
  selectedDate,
  onSelectDate,
}: SpendingTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxTotal = Math.max(1, ...series.map((d) => d.total));
  const totalWindowSpend = series.reduce((acc, d) => acc + d.total, 0);
  const activePoint =
    hoveredIndex !== null
      ? series[hoveredIndex]
      : selectedDate
        ? series.find((d) => d.date === selectedDate) ?? null
        : null;

  return (
    <section
      aria-label="14-day spending velocity"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            14-Day Spending Velocity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activePoint
              ? `${activePoint.shortLabel} · ${formatCurrency(activePoint.total, currency)} (${activePoint.count} ${activePoint.count === 1 ? 'entry' : 'entries'})`
              : `Click any day bar to isolate entries · 14d total ${formatCurrency(totalWindowSpend, currency)}`}
          </p>
        </div>

        {selectedDate && (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="min-h-[32px] px-2.5 py-1 text-xs font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg whitespace-nowrap transition-colors"
          >
            Clear Day Filter
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-14 gap-1.5 sm:gap-2 items-end h-28 pt-2">
        {series.map((point, index) => {
          const heightPercent = point.total > 0 ? Math.max(10, Math.round((point.total / maxTotal) * 100)) : 4;
          const isSelected = selectedDate === point.date;
          const isHovered = hoveredIndex === index;
          const hasSpend = point.total > 0;

          return (
            <button
              key={point.date}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : point.date)}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(index)}
              onBlur={() => setHoveredIndex(null)}
              aria-label={`${point.shortLabel}: ${formatCurrency(point.total, currency)} across ${point.count} entries`}
              aria-pressed={isSelected}
              className="group h-full flex flex-col items-center justify-end gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded-sm"
            >
              <div className="w-full flex-1 flex items-end">
                <div
                  className={`w-full rounded-t-md transition-all duration-150 ${
                    isSelected
                      ? 'bg-teal-700 dark:bg-teal-500'
                      : hasSpend
                        ? isHovered
                          ? 'bg-teal-600 dark:bg-teal-400'
                          : 'bg-slate-800 dark:bg-slate-300'
                        : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                  style={{height: `${heightPercent}%`}}
                />
              </div>
              <span
                className={`text-[10px] font-mono tabular-nums leading-none whitespace-nowrap ${
                  isSelected
                    ? 'font-bold text-teal-800 dark:text-teal-300'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {point.date.slice(8)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
