import { clsx } from 'clsx'

interface AvatarProps {
  name?: string | null
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-12 h-12 text-base',
}

function getInitials(name?: string | null): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0][0].toUpperCase()
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name ?? 'avatar'}
        className={clsx('rounded-full object-cover', sizes[size], className)}
      />
    )
  }

  return (
    <span
      className={clsx(
        'rounded-full bg-[var(--primary-light)] text-[var(--primary)] font-semibold flex items-center justify-center select-none',
        sizes[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  )
}
