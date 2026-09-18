import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { AGENDA_COLOR_PALETTE } from '../../lib/dias'

interface NovaAgendaModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export function NovaAgendaModal({ open, onClose, onCreated }: NovaAgendaModalProps) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(AGENDA_COLOR_PALETTE[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  function reset() {
    setNome('')
    setCor(AGENDA_COLOR_PALETTE[0])
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!nome.trim()) {
      setError('Informe o nome da agenda.')
      return
    }
    setSaving(true)
    const { error: insertError } = await supabase.from('agendas').insert({
      nome: nome.trim(),
      cor,
      ativo: true,
    })
    setSaving(false)
    if (insertError) {
      toast.error('Não foi possível criar a agenda.')
      return
    }
    toast.success('Agenda criada com sucesso.')
    reset()
    onCreated()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Nova agenda">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

        <div className="flex justify-end gap-2 pt-2">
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
