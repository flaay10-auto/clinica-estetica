import { formatDistanceToNowStrict } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const TZ = 'America/Sao_Paulo'

export function formatCurrencyBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function formatDateBR(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatDateTimeBR(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatTimeBR(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatShortDateBR(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(iso))
}

/** Tempo relativo (ex: "há 2 horas"). Aceita ISO string ou minutos já calculados. */
export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return `há ${formatDistanceToNowStrict(new Date(iso), { locale: ptBR })}`
}

export function formatRelativeMinutes(minutos: number | null | undefined): string {
  if (minutos === null || minutos === undefined) return '—'
  if (minutos < 60) return `há ${Math.max(0, Math.round(minutos))}min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `há ${horas}h`
  const dias = Math.round(horas / 24)
  return `há ${dias} dia${dias > 1 ? 's' : ''}`
}
