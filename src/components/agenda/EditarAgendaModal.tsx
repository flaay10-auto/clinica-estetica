import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { AGENDA_COLOR_PALETTE, DIA_ORDER, DIA_LABEL } from '../../lib/dias'
import type { Agenda, AgendaHours, DiaSemana } from '../../types'

interface EditarAgendaModalProps {
  agenda: Agenda | null
  onClose: () => void
  onSaved: () => void
}

type HoursForm = Record<DiaSemana, { aberto: boolean; hora_inicio: string; hora_fim: string; id: string | null }>

export function EditarAgendaModal({ agenda, onClose, onSaved }: EditarAgendaModalProps) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState(AGENDA_COLOR_PALETTE[0])
  const [hours, setHours] = useState<HoursForm | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (!agenda) {
      setHours(null)
      return
    }
    setNome(agenda.nome)
    setCor(agenda.cor)
    setLoading(true)
    supabase
      .from('agenda_hours')
      .select('*')
      .eq('agenda_id', agenda.id)
      .then(({ data }) => {
        const rows = (data as AgendaHours[]) ?? []
        const form = {} as HoursForm
        for (const dia of DIA_ORDER) {
          const row = rows.find(r => r.dia === dia)
          form[dia] = {
            aberto: row?.aberto ?? false,
            hora_inicio: row?.hora_inicio?.slice(0, 5) ?? '08:00',
            hora_fim: row?.hora_fim?.slice(0, 5) ?? '18:00',
            id: row?.id ?? null,
          }
        }
        setHours(form)
        setLoading(false)
      })
  }, [agenda])

  async function handleSave() {
    if (!agenda || !hours) return
    setSaving(true)

    const { error: agendaError } = await supabase
      .from('agendas')
      .update({ nome: nome.trim(), cor })
      .eq('id', agenda.id)

    const diasComId = DIA_ORDER.filter(dia => hours[dia].id !== null)
    const results = await Promise.all(
      diasComId.map(dia => {
        const h = hours[dia]
        return supabase
          .from('agenda_hours')
          .update({ aberto: h.aberto, hora_inicio: h.aberto ? h.hora_inicio : null, hora_fim: h.aberto ? h.hora_fim : null })
          .eq('id', h.id as string)
      })
    )
    setSaving(false)

    const hasError = agendaError || results.some(r => r.error)
    if (hasError) {
      toast.error('Não foi possível salvar as alterações.')
      return
    }
    toast.success('Agenda atualizada com sucesso.')
    onSaved()
    onClose()
  }

  return (
    <Modal open={!!agenda} onClose={onClose} title="Editar agenda" size="lg">
      <div className="flex flex-col gap-5">
        <Input label="Nome" value={nome} onChange={e => setNome(e.target.value)} />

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
          <p className="text-sm font-medium text-[var(--text-main)] mb-2">Horários de funcionamento</p>
          {loading || !hours ? (
            <div className="flex flex-col gap-2">
              {[...Array(7)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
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
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-card)]">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Salvar alterações
          </Button>
        </div>
      </div>
    </Modal>
  )
}
