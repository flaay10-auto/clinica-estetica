import React, { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { ContactAutocomplete, type ContactSelection } from './ContactAutocomplete'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import type { Agenda } from '../../types'

interface NovoAgendamentoModalProps {
  open: boolean
  onClose: () => void
  agenda: Agenda | null
  initialDate: string // YYYY-MM-DD
  initialTime: string // HH:mm
  onCreated: () => void
}

export function NovoAgendamentoModal({ open, onClose, agenda, initialDate, initialTime, onCreated }: NovoAgendamentoModalProps) {
  const [contact, setContact] = useState<ContactSelection | null>(null)
  const [procedimento, setProcedimento] = useState('')
  const [data, setData] = useState(initialDate)
  const [hora, setHora] = useState(initialTime)
  const [observacoes, setObservacoes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (open) {
      setData(initialDate)
      setHora(initialTime)
      setContact(null)
      setProcedimento('')
      setObservacoes('')
      setError(null)
    }
  }, [open, initialDate, initialTime])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!agenda) return
    if (!contact) {
      setError('Selecione um lead ou cliente.')
      return
    }
    if (!data || !hora) {
      setError('Informe data e hora.')
      return
    }

    setSaving(true)

    const inicioISO = `${data}T${hora}:00-03:00`
    const fimMs = new Date(inicioISO).getTime() + 60 * 60 * 1000
    const fimISO = new Date(fimMs).toISOString()

    // 1. Validar disponibilidade do slot
    const { data: conflitos } = await supabase
      .from('agendamentos_estetica')
      .select('id, data_hora_inicio, data_hora_fim')
      .eq('agenda_id', agenda.id)
      .neq('status', 'cancelado')
      .lt('data_hora_inicio', fimISO)
      .gt('data_hora_fim', inicioISO)

    if (conflitos && conflitos.length > 0) {
      setSaving(false)
      setError('Este horário já está ocupado nesta agenda.')
      return
    }

    // 2. Inserir agendamento (data_hora_fim calculada pelo banco)
    const { error: insertError } = await supabase.from('agendamentos_estetica').insert({
      agenda_id: agenda.id,
      lead_id: contact.type === 'lead' ? contact.id : null,
      cliente_id: contact.type === 'cliente' ? contact.id : null,
      procedimento_nome: procedimento.trim() || null,
      nome_lead: contact.nome,
      whatsapp_lead: contact.whatsapp,
      observacoes: observacoes.trim() || null,
      data_hora_inicio: inicioISO,
      status: 'agendado',
    })

    setSaving(false)

    if (insertError) {
      toast.error('Não foi possível criar o agendamento.')
      return
    }

    toast.success('Agendamento criado com sucesso.')
    onCreated()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo agendamento" size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ContactAutocomplete value={contact} onChange={setContact} />

        <Input
          label="Procedimento"
          value={procedimento}
          onChange={e => setProcedimento(e.target.value)}
          placeholder="Ex: Limpeza de pele"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Data" type="date" value={data} onChange={e => setData(e.target.value)} />
          <Input label="Hora" type="time" value={hora} onChange={e => setHora(e.target.value)} />
        </div>

        <Input label="Agenda" value={agenda?.nome ?? ''} disabled />

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-main)]">Observações</label>
          <textarea
            value={observacoes}
            onChange={e => setObservacoes(e.target.value)}
            rows={3}
            className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>

        {error && <p className="text-xs text-[var(--error)]">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Criar agendamento
          </Button>
        </div>
      </form>
    </Modal>
  )
}
