// Utilidades de data/hora fixadas em America/Sao_Paulo (UTC-3, sem horário de verão).

export type QuickFilterKey = 'hoje' | 'ontem' | '7dias' | '14semanas' | 'mes' | 'ano' | 'custom'

export const QUICK_FILTERS: { key: QuickFilterKey; label: string }[] = [
  { key: 'hoje', label: 'Hoje' },
  { key: 'ontem', label: 'Ontem' },
  { key: '7dias', label: 'Últimos 7 dias' },
  { key: '14semanas', label: 'Últimas 14 semanas' },
  { key: 'mes', label: 'Este mês' },
  { key: 'ano', label: 'Este ano' },
]

/** Data (YYYY-MM-DD) de hoje em São Paulo. */
export function todaySP(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

/** Soma (ou subtrai) dias a uma data YYYY-MM-DD, preservando o dia civil em São Paulo. */
export function addDaysSP(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T12:00:00-03:00`)
  base.setUTCDate(base.getUTCDate() + days)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(base)
}

export function startOfMonthSP(dateStr: string): string {
  const [y, m] = dateStr.split('-')
  return `${y}-${m}-01`
}

export function startOfYearSP(dateStr: string): string {
  const [y] = dateStr.split('-')
  return `${y}-01-01`
}

/** Converte uma data YYYY-MM-DD para o início/fim do dia em ISO com offset -03:00. */
export function dayStartISO(dateStr: string): string {
  return `${dateStr}T00:00:00-03:00`
}
export function dayEndISO(dateStr: string): string {
  return `${dateStr}T23:59:59.999-03:00`
}

export interface DateRange {
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  startISO: string
  endISO: string
}

function buildRange(startDate: string, endDate: string): DateRange {
  return { startDate, endDate, startISO: dayStartISO(startDate), endISO: dayEndISO(endDate) }
}

export function resolveQuickFilter(key: QuickFilterKey): DateRange {
  const today = todaySP()
  switch (key) {
    case 'hoje':
      return buildRange(today, today)
    case 'ontem': {
      const y = addDaysSP(today, -1)
      return buildRange(y, y)
    }
    case '7dias':
      return buildRange(addDaysSP(today, -6), today)
    case '14semanas':
      return buildRange(addDaysSP(today, -14 * 7 + 1), today)
    case 'mes':
      return buildRange(startOfMonthSP(today), today)
    case 'ano':
      return buildRange(startOfYearSP(today), today)
    case 'custom':
    default:
      return buildRange(today, today)
  }
}

export function customRange(startDate: string, endDate: string): DateRange {
  return buildRange(startDate, endDate)
}

/** Dia da semana (chave em português) de uma data YYYY-MM-DD, calculado em São Paulo. */
const WEEKDAY_MAP: Record<string, string> = {
  Sun: 'domingo',
  Mon: 'segunda',
  Tue: 'terca',
  Wed: 'quarta',
  Thu: 'quinta',
  Fri: 'sexta',
  Sat: 'sabado',
}

export function weekdaySP(dateStr: string): string {
  const dt = new Date(`${dateStr}T12:00:00-03:00`)
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
  }).format(dt)
  return WEEKDAY_MAP[short] || 'domingo'
}

export function hourSP(isoStr: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(new Date(isoStr))
  const hour = parts.find(p => p.type === 'hour')?.value ?? '0'
  return parseInt(hour, 10) % 24
}

/** Retorna a data (YYYY-MM-DD) da segunda-feira da semana que contém dateStr. */
export function mondaySP(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00-03:00`)
  const dow = d.getUTCDay() // 0=domingo .. 6=sábado
  const diff = dow === 0 ? -6 : 1 - dow
  return addDaysSP(dateStr, diff)
}

export function dateKeySP(isoStr: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(isoStr))
}
