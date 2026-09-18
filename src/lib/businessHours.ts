import { weekdaySP, hourSP } from './dateRange'
import type { ClinicHours, DiaSemana } from '../types'

const ORDER: DiaSemana[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo']
const ABBR: Record<DiaSemana, string> = {
  segunda: 'seg',
  terca: 'ter',
  quarta: 'qua',
  quinta: 'qui',
  sexta: 'sex',
  sabado: 'sáb',
  domingo: 'dom',
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** Verifica se um timestamp ISO cai dentro do horário comercial configurado. */
export function isWithinBusinessHours(iso: string, hours: ClinicHours[]): boolean {
  if (hours.length === 0) return true
  const dateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(iso))
  const dia = weekdaySP(dateStr) as DiaSemana
  const config = hours.find(h => h.dia === dia)
  if (!config || !config.aberto || !config.hora_inicio || !config.hora_fim) return false

  const minutosNoDia = hourSP(iso) * 60 + new Date(iso).getUTCMinutes()
  const inicio = timeToMinutes(config.hora_inicio)
  const fim = timeToMinutes(config.hora_fim)
  return minutosNoDia >= inicio && minutosNoDia < fim
}

/** Monta texto resumido do horário comercial, agrupando dias consecutivos com mesmo horário. */
export function formatBusinessHoursSummary(hours: ClinicHours[]): string {
  const byDay = new Map(hours.map(h => [h.dia, h]))
  const groups: { days: DiaSemana[]; inicio: string; fim: string }[] = []

  for (const dia of ORDER) {
    const h = byDay.get(dia)
    if (!h || !h.aberto || !h.hora_inicio || !h.hora_fim) continue
    const last = groups[groups.length - 1]
    if (last && last.inicio === h.hora_inicio && last.fim === h.hora_fim) {
      last.days.push(dia)
    } else {
      groups.push({ days: [dia], inicio: h.hora_inicio, fim: h.hora_fim })
    }
  }

  if (groups.length === 0) return 'nenhum horário configurado'

  return groups
    .map(g => {
      const label =
        g.days.length > 1 ? `${ABBR[g.days[0]]} a ${ABBR[g.days[g.days.length - 1]]}` : ABBR[g.days[0]]
      return `${label} ${g.inicio.slice(0, 5)}–${g.fim.slice(0, 5)}`
    })
    .join(', ')
}
