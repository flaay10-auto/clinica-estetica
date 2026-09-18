import type { DiaSemana } from '../types'

export const DIA_ORDER: DiaSemana[] = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']

export const DIA_LABEL: Record<DiaSemana, string> = {
  domingo: 'Domingo',
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
}

/** Mapeia dia semana (pt) para o índice usado pelo FullCalendar (0 = domingo). */
export const DIA_TO_FC_DOW: Record<DiaSemana, number> = {
  domingo: 0,
  segunda: 1,
  terca: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sabado: 6,
}

export const AGENDA_COLOR_PALETTE = [
  '#C47E7E',
  '#7A9E87',
  '#E8A87C',
  '#8C9EC4',
  '#B08CC4',
  '#C4A87E',
  '#6FA8A0',
  '#C47EA0',
]
