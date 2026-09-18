import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { AGENDA_COLOR_PALETTE, DIA_ORDER, DIA_LABEL } from '../../lib/dias'
import type { DiaSemana } from '../../types'

interface NovaAgendaModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

type HoursForm = Record<DiaSemana, { aberto: boolean; hora_inicio: string; hora_fim: string }>

function defaultHours(): HoursForm {
  const form = {} as HoursForm
  for (const dia of DIA_ORDER) {
    form[dia] = { aberto: dia !== 'domingo', hora_inicio: '08:00', hora_fim: '18:00' }
  }
  return form
}

export function NovaAgendaModal({ open, onClose, onCreated }: NovaAgendaModalProps) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(AGENDA_COLOR_PALETTE[0])
  const [hours, setHours] = useState<HoursForm>(defaultHours())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  function reset() {
    setNome('')
    setCor(AGENDA_COLOR_PALETTE[0])
    setHours(defaultHours())
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nome.trim()) {
      setError('Informe o nome da agenda.')
      return
    }
    setSaving(true)

    const { data: novaAgenda, error: insertError } = await supabase
      .from('agendas')
      .insert({ nome: nome.trim(), cor, ativo: true })
      .select('id')
      .single()

    if (insertError || !novaAgenda) {
      setSaving(false)
      toast.error('Não foi possível criar a agenda.')
      return
    }

    const { error: hoursError } = await supabase.from('agenda_hours').insert(
      DIA_ORDER.map(dia => ({
        agenda_id: novaAgenda.id,
        dia,
        aberto: hours[dia].aberto,
        hora_inicio: hours[dia].aberto ? hours[dia].hora_inicio : null,
        hora_fim: hours[dia].aberto ? hours[dia].hora_fim : null,
      }))
    )

    setSaving(false)

    if (hoursError) {
      toast.error('Agenda criada, mas não foi possível salvar o horário de funcionamento. Edite a agenda para ajustar.')
    } else {
      toast.success('Agenda criada com sucesso.')
    }
    reset()
    onCreated()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Nova agenda" size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input label="Nome da agenda" value={nome} onChange={e => setNome(e.target.value)} error={error ?? undefined} />

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-main)]">Cor</label>
          <div className="flex flex-wrap gap-2">
            {AGENDA_COLOR_PALETTE.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCor(c)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                style={{ backgroundColor: c }}
              >
                {cor === c && <Check size={16} className="text-white" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-[var(--text-main)] mb-2">Horário de funcionamento</p>
          <p className="text-xs text-[var(--text-muted)] mb-3">
            Dias e horários em que essa agenda aceita agendamentos, toda semana. Pode ser ajustado depois em "Editar agenda".
          </p>
          <div className="flex flex-col gap-2">
            {DIA_ORDER.map(dia => (
              <div key={dia} className="flex items-center gap-3">
                <label className="flex items-center gap-2 w-28 shrink-0 text-sm text-[var(--text-main)]">
                  <input
                    type="checkbox"
                    checked={hours[dia].aberto}
                    onChange={e => setHours({ ...hours, [dia]: { ...hours[dia], aberto: e.target.checked } })}
                    className="accent-[var(--primary)]"
                  />
                  {DIA_LABEL[dia]}
                </label>
                <input
                  type="time"
                  value={hours[dia].hora_inicio}
                  disabled={!hours[dia].aberto}
                  onChange={e => setHours({ ...hours, [dia]: { ...hours[dia], hora_inicio: e.target.value } })}
                  className="rounded-[8px] border border-[var(--border-card)] px-2 py-1.5 text-sm bg-[var(--bg-card)] text-[var(--text-main)] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <span className="text-[var(--text-muted)] text-sm">até</span>
                <input
                  type="time"
                  value={hours[dia].hora_fim}
                  disabled={!hours[dia].aberto}
                  onChange={e => setHours({ ...hours, [dia]: { ...hours[dia], hora_fim: e.target.value } })}
                  className="rounded-[8px] border border-[var(--border-card)] px-2 py-1.5 text-sm bg-[var(--bg-card)] text-[var(--text-main)] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-card)]">
          <Button type="button" variant="ghost" onClick={() => { reset(); onClose() }} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Criar agenda
          </Button>
        </div>
      </form>
    </Modal>
  )
}
