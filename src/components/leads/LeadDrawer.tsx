import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil, Save, X as XIcon, Calendar } from 'lucide-react'
import { Drawer } from '../ui/Drawer'
import { Badge, leadStatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Skeleton } from '../ui/Skeleton'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { formatCurrencyBRL, formatDateBR, formatDateTimeBR } from '../../lib/format'
import type { Lead } from '../../types'

interface LeadDrawerProps {
  leadId: string | null
  onClose: () => void
  onUpdated?: (lead: Lead) => void
}

interface EditableFields {
  nome_lead: string
  procedimento_interesse: string
  motivo_contato: string
  observacoes: string
  valor_pago: string
  data_nascimento: string
  genero: string
}

function toEditable(lead: Lead): EditableFields {
  return {
    nome_lead: lead.nome_lead ?? '',
    procedimento_interesse: lead.procedimento_interesse ?? '',
    motivo_contato: lead.motivo_contato ?? '',
    observacoes: lead.observacoes ?? '',
    valor_pago: lead.valor_pago !== null ? String(lead.valor_pago) : '',
    data_nascimento: lead.data_nascimento ?? '',
    genero: lead.genero ?? '',
  }
}

export function LeadDrawer({ leadId, onClose, onUpdated }: LeadDrawerProps) {
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [fields, setFields] = useState<EditableFields | null>(null)
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    if (!leadId) {
      setLead(null)
      setEditing(false)
      return
    }
    setLoading(true)
    supabase
      .from('leads_estetica')
      .select(
        'id, nome_lead, whatsapp_lead, status, procedimento_interesse, motivo_contato, resumo_conversa, inicio_atendimento, ultima_mensagem, minutos_ultima_mensagem, follow_up_1, follow_up_2, follow_up_3, data_agendamento, id_agendamento, valor_pago, data_nascimento, genero, observacoes'
      )
      .eq('id', leadId)
      .single()
      .then(({ data }) => {
        setLead((data as Lead) ?? null)
        setLoading(false)
      })
  }, [leadId])

  function startEditing() {
    if (!lead) return
    setFields(toEditable(lead))
    setEditing(true)
  }

  async function saveEdits() {
    if (!lead || !fields) return
    setSaving(true)
    const payload = {
      nome_lead: fields.nome_lead.trim() || null,
      procedimento_interesse: fields.procedimento_interesse.trim() || null,
      motivo_contato: fields.motivo_contato.trim() || null,
      observacoes: fields.observacoes.trim() || null,
      valor_pago: fields.valor_pago.trim() ? Number(fields.valor_pago) : null,
      data_nascimento: fields.data_nascimento || null,
      genero: fields.genero || null,
    }
    const { data, error } = await supabase
      .from('leads_estetica')
      .update(payload)
      .eq('id', lead.id)
      .select()
      .single()
    setSaving(false)
    if (error) {
      toast.error('Não foi possível salvar as alterações.')
      return
    }
    setLead(data as Lead)
    setEditing(false)
    toast.success('Lead atualizado com sucesso.')
    if (data) onUpdated?.(data as Lead)
  }

  return (
    <Drawer open={!!leadId} onClose={onClose} title="Detalhes do lead">
      {loading || !lead ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-2xl text-[var(--text-main)]">
                {lead.nome_lead ?? 'Lead sem nome'}
              </h3>
              <p className="text-sm text-[var(--text-muted)]">{lead.whatsapp_lead}</p>
            </div>
            <Badge variant={leadStatusBadge(lead.status).variant}>
              {leadStatusBadge(lead.status).label}
            </Badge>
          </div>

          {!editing ? (
            <>
              <Field label="Procedimento de interesse" value={lead.procedimento_interesse} />
              <Field label="Motivo do contato" value={lead.motivo_contato} />
              <Field label="Resumo da conversa" value={lead.resumo_conversa} />

              <div className="grid grid-cols-2 gap-4">
                <Field label="Início do atendimento" value={formatDateTimeBR(lead.inicio_atendimento)} />
                <Field label="Última mensagem" value={formatDateTimeBR(lead.ultima_mensagem)} />
              </div>

              {(lead.follow_up_1 || lead.follow_up_2 || lead.follow_up_3) && (
                <div>
                  <p className="text-xs font-medium text-[var(--text-muted)] mb-1.5">Follow ups</p>
                  <div className="flex flex-col gap-1">
                    {lead.follow_up_1 && (
                      <p className="text-sm text-[var(--text-main)]">1º — {formatDateTimeBR(lead.follow_up_1)}</p>
                    )}
                    {lead.follow_up_2 && (
                      <p className="text-sm text-[var(--text-main)]">2º — {formatDateTimeBR(lead.follow_up_2)}</p>
                    )}
                    {lead.follow_up_3 && (
                      <p className="text-sm text-[var(--text-main)]">3º — {formatDateTimeBR(lead.follow_up_3)}</p>
                    )}
                  </div>
                </div>
              )}

              {lead.data_agendamento && (
                <Field label="Data do agendamento" value={formatDateTimeBR(lead.data_agendamento)} />
              )}
              {lead.valor_pago !== null && (
                <Field label="Valor pago" value={formatCurrencyBRL(lead.valor_pago)} />
              )}
              {(lead.data_nascimento || lead.genero) && (
                <div className="grid grid-cols-2 gap-4">
                  {lead.data_nascimento && (
                    <Field label="Data de nascimento" value={formatDateBR(lead.data_nascimento)} />
                  )}
                  {lead.genero && <Field label="Gênero" value={lead.genero} />}
                </div>
              )}
              {lead.observacoes && <Field label="Observações" value={lead.observacoes} />}

              <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-card)]">
                {lead.id_agendamento && (
                  <Button variant="secondary" icon={<Calendar size={16} />} onClick={() => navigate('/agenda')}>
                    Ver agendamento
                  </Button>
                )}
                <Button variant="ghost" icon={<Pencil size={16} />} onClick={startEditing}>
                  Editar
                </Button>
              </div>
            </>
          ) : (
            fields && (
              <div className="flex flex-col gap-4">
                <Input
                  label="Nome"
                  value={fields.nome_lead}
                  onChange={e => setFields({ ...fields, nome_lead: e.target.value })}
                />
                <Input
                  label="Procedimento de interesse"
                  value={fields.procedimento_interesse}
                  onChange={e => setFields({ ...fields, procedimento_interesse: e.target.value })}
                />
                <Input
                  label="Motivo do contato"
                  value={fields.motivo_contato}
                  onChange={e => setFields({ ...fields, motivo_contato: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Valor pago (R$)"
                    type="number"
                    step="0.01"
                    value={fields.valor_pago}
                    onChange={e => setFields({ ...fields, valor_pago: e.target.value })}
                  />
                  <Input
                    label="Data de nascimento"
                    type="date"
                    value={fields.data_nascimento}
                    onChange={e => setFields({ ...fields, data_nascimento: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[var(--text-main)]">Gênero</label>
                  <select
                    value={fields.genero}
                    onChange={e => setFields({ ...fields, genero: e.target.value })}
                    className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  >
                    <option value="">—</option>
                    <option value="feminino">Feminino</option>
                    <option value="masculino">Masculino</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[var(--text-main)]">Observações</label>
                  <textarea
                    value={fields.observacoes}
                    onChange={e => setFields({ ...fields, observacoes: e.target.value })}
                    rows={3}
                    className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" icon={<XIcon size={16} />} onClick={() => setEditing(false)} disabled={saving}>
                    Cancelar
                  </Button>
                  <Button icon={<Save size={16} />} onClick={saveEdits} loading={saving}>
                    Salvar
                  </Button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </Drawer>
  )
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">{label}</p>
      <p className="text-sm text-[var(--text-main)] whitespace-pre-wrap">{value}</p>
    </div>
  )
}
