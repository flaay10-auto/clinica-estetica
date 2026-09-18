import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { Badge, agendamentoStatusBadge } from '../ui/Badge'
import { Input } from '../ui/Input'
import { ConfirmModal } from '../ui/ConfirmModal'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { formatDateTimeBR } from '../../lib/format'
import { dateKeySP } from '../../lib/dateRange'
import type { Agendamento, AgendamentoStatus, Agenda } from '../../types'

const STATUS_OPTIONS: AgendamentoStatus[] = ['agendado', 'confirmado', 'compareceu', 'faltou', 'cancelado']

interface AgendamentoDetailModalProps {
  agendamento: Agendamento | null
  agenda: Agenda | null
  onClose: () => void
  onChanged: () => void
}

export function AgendamentoDetailModal({ agendamento, agenda, onClose, onChanged }: AgendamentoDetailModalProps) {
  const [savingStatus, setSavingStatus] = useState(false)
  const [reagendando, setReagendando] = useState(false)
  const [novaData, setNovaData] = useState('')
  const [novaHora, setNovaHora] = useState('')
  const [reagendarError, setReagendarError] = useState<string | null>(null)
  const [savingReagendar, setSavingReagendar] = useState(false)
  const [confirmCancelar, setConfirmCancelar] = useState(false)
  const toast = useToast()

  if (!agendamento) return null

  async function handleStatusChange(status: AgendamentoStatus) {
    if (!agendamento) return
    setSavingStatus(true)
    const { error } = await supabase.from('agendamentos_estetica').update({ status }).eq('id', agendamento.id)
    setSavingStatus(false)
    if (error) {
      toast.error('Não foi possível atualizar o status.')
      return
    }
    toast.success(status === 'compareceu' ? 'Status atualizado. Lead promovido a cliente.' : 'Status atualizado.')
    onChanged()
  }

  function startReagendar() {
    setNovaData(dateKeySP(agendamento!.data_hora_inicio))
    setNovaHora(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }).format(
        new Date(agendamento!.data_hora_inicio)
      )
    )
    setReagendarError(null)
    setReagendando(true)
  }

  async function handleReagendar() {
    if (!agendamento || !novaData || !novaHora) {
      setReagendarError('Informe data e hora.')
      return
    }
    setSavingReagendar(true)
    const inicioISO = `${novaData}T${novaHora}:00-03:00`
    const fimMs = new Date(inicioISO).getTime() + 60 * 60 * 1000
    const fimISO = new Date(fimMs).toISOString()

    const { data: conflitos } = await supabase
      .from('agendamentos_estetica')
      .select('id')
      .eq('agenda_id', agendamento.agenda_id)
      .neq('status', 'cancelado')
      .neq('id', agendamento.id)
      .lt('data_hora_inicio', fimISO)
      .gt('data_hora_fim', inicioISO)

    if (conflitos && conflitos.length > 0) {
      setSavingReagendar(false)
      setReagendarError('Este horário já está ocupado nesta agenda.')
      return
    }

    const { error } = await supabase
      .from('agendamentos_estetica')
      .update({ data_hora_inicio: inicioISO, status: 'agendado' })
      .eq('id', agendamento.id)

    setSavingReagendar(false)
    if (error) {
      toast.error('Não foi possível reagendar.')
      return
    }
    toast.success('Agendamento reagendado.')
    setReagendando(false)
    onChanged()
  }

  async function handleCancelar() {
    const { error } = await supabase.from('agendamentos_estetica').update({ status: 'cancelado' }).eq('id', agendamento!.id)
    setConfirmCancelar(false)
    if (error) {
      toast.error('Não foi possível cancelar.')
      return
    }
    toast.success('Agendamento cancelado.')
    onChanged()
  }

  return (
    <>
      <Modal open={!!agendamento} onClose={onClose} title="Agendamento" size="md">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">{agendamento.nome_lead ?? 'Sem nome'}</p>
              <p className="text-xs text-[var(--text-muted)]">{agendamento.whatsapp_lead}</p>
            </div>
            <Badge variant={agendamentoStatusBadge(agendamento.status).variant}>
              {agendamentoStatusBadge(agendamento.status).label}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Procedimento</p>
              <p className="text-[var(--text-main)]">{agendamento.procedimento_nome ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Agenda</p>
              <p className="text-[var(--text-main)]">{agenda?.nome ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Início</p>
              <p className="text-[var(--text-main)]">{formatDateTimeBR(agendamento.data_hora_inicio)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Fim</p>
              <p className="text-[var(--text-main)]">{formatDateTimeBR(agendamento.data_hora_fim)}</p>
            </div>
          </div>

          {agendamento.observacoes && (
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Observações</p>
              <p className="text-sm text-[var(--text-main)] whitespace-pre-wrap">{agendamento.observacoes}</p>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-main)]">Alterar status</label>
            <select
              value={agendamento.status}
              disabled={savingStatus}
              onChange={e => handleStatusChange(e.target.value as AgendamentoStatus)}
              className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>
                  {agendamentoStatusBadge(s).label}
                </option>
              ))}
            </select>
          </div>

          {reagendando ? (
            <div className="flex flex-col gap-3 rounded-[8px] border border-[var(--border-card)] p-3">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Nova data" type="date" value={novaData} onChange={e => setNovaData(e.target.value)} />
                <Input label="Nova hora" type="time" value={novaHora} onChange={e => setNovaHora(e.target.value)} />
              </div>
              {reagendarError && <p className="text-xs text-[var(--error)]">{reagendarError}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setReagendando(false)} disabled={savingReagendar}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={handleReagendar} loading={savingReagendar}>
                  Salvar novo horário
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2 pt-2 border-t border-[var(--border-card)]">
              <Button variant="secondary" size="sm" onClick={startReagendar} disabled={agendamento.status === 'cancelado'}>
                Reagendar
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmCancelar(true)}
                disabled={agendamento.status === 'cancelado'}
              >
                Cancelar agendamento
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={confirmCancelar}
        onClose={() => setConfirmCancelar(false)}
        onConfirm={handleCancelar}
        title="Cancelar agendamento"
        message="Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita."
        confirmLabel="Cancelar agendamento"
        variant="danger"
      />
    </>
  )
}
