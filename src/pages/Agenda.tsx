import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { AgendaBlock } from '../components/agenda/AgendaBlock'
import { NovaAgendaModal } from '../components/agenda/NovaAgendaModal'
import { EditarAgendaModal } from '../components/agenda/EditarAgendaModal'
import { NovoAgendamentoModal } from '../components/agenda/NovoAgendamentoModal'
import { AgendamentoDetailModal } from '../components/agenda/AgendamentoDetailModal'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { addDaysSP, mondaySP, todaySP } from '../lib/dateRange'
import { formatShortDateBR } from '../lib/format'
import type { Agenda as AgendaType, Agendamento } from '../types'

export default function Agenda() {
  const { role } = useAuth()
  const isAdmin = role === 'admin'
  const toast = useToast()

  const [agendas, setAgendas] = useState<AgendaType[]>([])
  const [loading, setLoading] = useState(true)
  const [weekStart, setWeekStart] = useState(() => mondaySP(todaySP()))

  const [novaAgendaOpen, setNovaAgendaOpen] = useState(false)
  const [editAgenda, setEditAgenda] = useState<AgendaType | null>(null)
  const [deleteAgenda, setDeleteAgenda] = useState<AgendaType | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [novoSlot, setNovoSlot] = useState<{ agenda: AgendaType; date: string; time: string } | null>(null)
  const [detail, setDetail] = useState<{ agendamento: Agendamento; agenda: AgendaType } | null>(null)

  async function loadAgendas() {
    setLoading(true)
    const { data } = await supabase.from('agendas').select('*').eq('ativo', true).order('created_at', { ascending: true })
    setAgendas((data as AgendaType[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    loadAgendas()
    const channel = supabase
      .channel('agendas_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agendas' }, () => loadAgendas())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function handleConfirmDelete() {
    if (!deleteAgenda) return
    setDeleting(true)
    const { error } = await supabase.from('agendas').update({ ativo: false }).eq('id', deleteAgenda.id)
    setDeleting(false)
    setDeleteAgenda(null)
    if (error) {
      toast.error('Não foi possível excluir a agenda.')
      return
    }
    toast.success('Agenda excluída.')
    loadAgendas()
  }

  const weekEnd = addDaysSP(weekStart, 6)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setWeekStart(w => addDaysSP(w, -7))}
            className="p-2 rounded-[8px] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-medium text-[var(--text-main)] min-w-[160px] text-center">
            {formatShortDateBR(`${weekStart}T12:00:00-03:00`)} – {formatShortDateBR(`${weekEnd}T12:00:00-03:00`)}
          </span>
          <button
            onClick={() => setWeekStart(w => addDaysSP(w, 7))}
            className="p-2 rounded-[8px] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors"
          >
            <ChevronRight size={16} />
          </button>
          <button
            onClick={() => setWeekStart(mondaySP(todaySP()))}
            className="text-xs text-[var(--primary)] hover:underline"
          >
            hoje
          </button>
        </div>

        <Button icon={<Plus size={16} />} onClick={() => setNovaAgendaOpen(true)}>
          Nova agenda
        </Button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : agendas.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nenhuma agenda criada" description="Crie a primeira agenda para começar a receber agendamentos." />
      ) : (
        <div className="flex flex-col gap-6">
          {agendas.map(agenda => (
            <AgendaBlock
              key={agenda.id}
              agenda={agenda}
              weekStart={weekStart}
              isAdmin={isAdmin}
              onEdit={setEditAgenda}
              onDelete={setDeleteAgenda}
              onSlotClick={(a, date, time) => setNovoSlot({ agenda: a, date, time })}
              onEventClick={(agendamento, agenda) => setDetail({ agendamento, agenda })}
            />
          ))}
        </div>
      )}

      <NovaAgendaModal open={novaAgendaOpen} onClose={() => setNovaAgendaOpen(false)} onCreated={loadAgendas} />

      <EditarAgendaModal agenda={editAgenda} onClose={() => setEditAgenda(null)} onSaved={loadAgendas} />

      <ConfirmModal
        open={!!deleteAgenda}
        onClose={() => setDeleteAgenda(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir agenda"
        message={`Tem certeza que deseja excluir a agenda "${deleteAgenda?.nome}"? Ela deixará de aparecer, mas os agendamentos existentes são preservados.`}
        confirmLabel="Excluir"
        variant="danger"
        loading={deleting}
      />

      <NovoAgendamentoModal
        open={!!novoSlot}
        onClose={() => setNovoSlot(null)}
        agenda={novoSlot?.agenda ?? null}
        initialDate={novoSlot?.date ?? todaySP()}
        initialTime={novoSlot?.time ?? '09:00'}
        onCreated={() => {}}
      />

      <AgendamentoDetailModal
        agendamento={detail?.agendamento ?? null}
        agenda={detail?.agenda ?? null}
        onClose={() => setDetail(null)}
        onChanged={() => setDetail(null)}
      />
    </div>
  )
}
