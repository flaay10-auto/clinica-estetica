import { clsx } from 'clsx'
import { QUICK_FILTERS } from '../../lib/dateRange'
import { todaySP } from '../../lib/dateRange'
import type { UseDateFilterReturn } from '../../lib/useDateFilter'

interface DateRangeFilterProps {
  filter: UseDateFilterReturn
}

export function DateRangeFilter({ filter }: DateRangeFilterProps) {
  const { key, customStart, customEnd, selectQuick, selectCustom } = filter
  const max = todaySP()

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
      <div className="flex flex-wrap gap-1.5">
        {QUICK_FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => selectQuick(f.key)}
            className={clsx(
              'px-3 py-1.5 rounded-[8px] text-sm font-medium transition-colors border',
              key === f.key
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-transparent text-[var(--text-muted)] border-[var(--border-card)] hover:border-[var(--primary)] hover:text-[var(--primary)]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <input
          type="date"
          value={customStart}
          max={max}
          onChange={e => selectCustom(e.target.value, customEnd < e.target.value ? e.target.value : customEnd)}
          className="rounded-[8px] border border-[var(--border-card)] px-2.5 py-1.5 bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
        <span className="text-[var(--text-muted)]">até</span>
        <input
          type="date"
          value={customEnd}
          max={max}
          min={customStart}
          onChange={e => selectCustom(customStart, e.target.value)}
          className="rounded-[8px] border border-[var(--border-card)] px-2.5 py-1.5 bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
      </div>
    </div>
  )
}
