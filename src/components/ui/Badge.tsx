import React from 'react'
import { clsx } from 'clsx'

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variants: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  error:   'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info:    'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  neutral: 'bg-[var(--primary-light)] text-[var(--primary)]',
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

// Helpers para mapear status dos domínios
export function leadStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    iniciou_atendimento:  { label: 'Iniciou o Atendimento', variant: 'neutral' },
    conversando:          { label: 'Conversando',           variant: 'info' },
    agendado:             { label: 'Agendado',              variant: 'success' },
    compareceu:           { label: 'Compareceu',            variant: 'success' },
    cancelou_agendamento: { label: 'Cancelou',               variant: 'warning' },
    follow_up:            { label: 'Follow Up',              variant: 'warning' },
    abandonou_conversa:   { label: 'Abandonou',              variant: 'neutral' },
  }
  return map[status] ?? { label: status, variant: 'neutral' as BadgeVariant }
}

export function agendamentoStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    agendado:   { label: 'Agendado',   variant: 'info' },
    confirmado: { label: 'Confirmado', variant: 'success' },
    compareceu: { label: 'Compareceu', variant: 'success' },
    faltou:     { label: 'Faltou',     variant: 'error' },
    cancelado:  { label: 'Cancelado',  variant: 'error' },
  }
  return map[status] ?? { label: status, variant: 'neutral' as BadgeVariant }
}
