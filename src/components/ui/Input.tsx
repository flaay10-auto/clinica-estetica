import React from 'react'
import { clsx } from 'clsx'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--text-main)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={clsx(
          'w-full rounded-[8px] border px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] transition-colors duration-150',
          'focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent',
          error
            ? 'border-[var(--error)]'
            : 'border-[var(--border-card)] hover:border-[var(--primary)]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[var(--error)]">{error}</p>}
      {hint && !error && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  )
}
