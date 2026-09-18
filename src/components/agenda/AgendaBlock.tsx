import { useEffect, useMemo, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { DateClickArg } from '@fullcalendar/interaction'
import type { EventClickArg } from '@fullcalendar/core'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import { Pencil, Trash2 } from 'lucide-react'
import { Card } from '../ui/Card'
import { supabase } from '../../lib/supabase'
import { DIA_TO_FC_DOW } from '../../lib/dias'
import { dayStartISO, dayEndISO, addDaysSP } from '../../lib/dateRange'
import type { Agenda, AgendaHours, Agendamento } from '../../types'

interface AgendaBlockProps {
  agenda: Agenda
  weekStart: string
  isAdmin: boolean
  onEdit: (agenda: Agenda) => void
  onDelete: (agenda: Agenda) => void
  onSlotClick: (agenda: Agenda, date: string, time: string) => void
  onEventClick: (agendamento: Agendamento, agenda: Agenda) => void
}

export function AgendaBlock({ agenda, weekStart, isAdmin, onEdit, onDelete, onSlotClick, onEventClick }: AgendaBlockProps) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([])
  const [businessHours, setBusinessHours] = useState<any[]>([])

  const weekEnd = useMemo(() => addDaysSP(weekStart, 6), [weekStart])

  async function loadEvents() {
    const { data } = await supabase
      .from('agendamentos_estetica')
      .select('*')
      .eq('agenda_id', agenda.id)
      .neq('status', 'cancelado')
      .gte('data_hora_inicio', dayStartISO(weekStart))
      .lte('data_hora_inicio', dayEndISO(weekEnd))
    setAgendamentos((data as Agendamento[]) ?? [])
  }

  useEffect(() => {
    loadEvents()

    const channel = supabase
      .channel(`agenda_${agenda.id}_agendamentos`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agendamentos_estetica', filter: `agenda_id=eq.${agenda.id}` },
        () => loadEvents()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agenda.id, weekStart])

  useEffect(() => {
    supabase
      .from('agenda_hours')
      .select('*')
      .eq('agenda_id', agenda.id)
      .then(({ data }) => {
        const rows = (data as AgendaHours[]) ?? []
        const bh = rows
          .filter(r => r.aberto && r.hora_inicio && r.hora_fim)
          .map(r => ({
            daysOfWeek: [DIA_TO_FC_DOW[r.dia]],
            startTime: r.hora_inicio!.slice(0, 5),
            endTime: r.hora_fim!.slice(0, 5),
          }))
        setBusinessHours(bh)
      })
  }, [agenda.id])

  const events = agendamentos.map(a => ({
    id: a.id,
    title: `${a.nome_lead ?? 'Sem nome'}${a.procedimento_nome ? ' — ' + a.procedimento_nome : ''}`,
    start: a.data_hora_inicio,
    end: a.data_hora_fim,
    backgroundColor: agenda.cor,
    borderColor: agenda.cor,
    extendedProps: { agendamento: a },
  }))

  function handleDateClick(arg: DateClickArg) {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(arg.date)
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(arg.date)
    onSlotClick(agenda, date, time)
  }

  function handleEventClick(arg: EventClickArg) {
    const agendamento = arg.event.extendedProps.agendamento as Agendamento
    onEventClick(agendamento, agenda)
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-card)]">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: agenda.cor }} />
          <h3 className="font-heading text-lg font-semibold text-[var(--text-main)]">{agenda.nome}</h3>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(agenda)}
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] transition-colors"
              title="Editar agenda"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={() => onDelete(agenda)}
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 transition-colors"
              title="Excluir agenda"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>
      <div className="p-3 overflow-x-auto fc-theme-clinic">
        <FullCalendar
          key={weekStart}
          plugins={[timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          initialDate={weekStart}
          locale={ptBrLocale}
          headerToolbar={false}
          slotMinTime="06:00:00"
          slotMaxTime="22:00:00"
          slotDuration="00:60:00"
          allDaySlot={false}
          height="auto"
          events={events}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          businessHours={businessHours}
          eventColor={agenda.cor}
        />
      </div>
    </Card>
  )
}
