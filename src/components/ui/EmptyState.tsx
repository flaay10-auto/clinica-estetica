import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-12 px-4">
      <div className="w-12 h-12 rounded-full bg-[var(--primary-light)] flex items-center justify-center">
        <Icon size={22} className="text-[var(--primary)]" strokeWidth={1.5} />
      </div>
      <p className="text-sm font-medium text-[var(--text-main)]">{title}</p>
      {description && (
        <p className="text-xs text-[var(--text-muted)] max-w-xs">{description}</p>
      )}
    </div>
  )
}
