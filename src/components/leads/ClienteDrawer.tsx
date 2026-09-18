import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Kanban, CalendarCheck } from 'lucide-react'
import { Drawer } from '../ui/Drawer'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { EmptyState } from '../ui/EmptyState'
import { supabase } from '../../lib/supabase'
import { formatCurrencyBRL, formatDateBR, formatDateTimeBR } from '../../lib/format'
import type { Cliente, Lead, Agendamento } from '../../types'

interface ClienteDrawerProps {
  clienteId: string | null
  onClose: () => void
}

export function ClienteDrawer({ clienteId, onClose }: ClienteDrawerProps) {
  const [cliente, setCliente] = useState<(Cliente & { lead: Lead }) | null>(null)
  const [historico, setHistorico] = useState<Agendamento[]>([])
  const [proximo, setProximo] = useState<Agendamento | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!clienteId) {
      setCliente(null)
      return
    }
    setLoading(true)
    ;(async () => {
      const { data: clienteData } = await supabase
        .from('clientes_estetica')
        .select(
          '*, lead:leads_estetica(id, nome_lead, whatsapp_lead, status, procedimento_interesse, motivo_contato, valor_pago, data_nascimento, genero, observacoes)'
        )
        .eq('id', clienteId)
        .single()

      if (clienteData) {
        setCliente(clienteData as unknown as Cliente & { lead: Lead })
        const leadId = (clienteData as any).lead_id

        const { data: hist } = await supabase
          .from('agendamentos_estetica')
          .select('*')
          .eq('lead_id', leadId)
          .eq('status', 'compareceu')
          .order('data_hora_inicio', { ascending: false })
        setHistorico((hist as Agendamento[]) ?? [])

        const { data: prox } = await supabase
          .from('agendamentos_estetica')
          .select('*')
          .eq('lead_id', leadId)
          .gte('data_hora_inicio', new Date().toISOString())
          .neq('status', 'cancelado')
          .order('data_hora_inicio', { ascending: true })
          .limit(1)
          .maybeSingle()
        setProximo((prox as Agendamento) ?? null)
      }
      setLoading(false)
    })()
  }, [clienteId])

  return (
    <Drawer open={!!clienteId} onClose={onClose} title="Detalhes do cliente">
      {loading || !cliente ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div>
            <h3 className="font-heading text-2xl text-[var(--text-main)]">{cliente.lead.nome_lead ?? 'Sem nome'}</h3>
            <p className="text-sm text-[var(--text-muted)]">{cliente.lead.whatsapp_lead}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Cliente desde</p>
            <p className="text-sm text-[var(--text-main)]">{formatDateBR(cliente.data_primeira_visita)}</p>
          </div>

          {cliente.lead.data_nascimento && (
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Data de nascimento</p>
              <p className="text-sm text-[var(--text-main)]">{formatDateBR(cliente.lead.data_nascimento)}</p>
            </div>
          )}
          {cliente.lead.genero && (
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Gênero</p>
              <p className="text-sm text-[var(--text-main)]">{cliente.lead.genero}</p>
            </div>
          )}
          {cliente.lead.valor_pago !== null && (
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Valor pago</p>
              <p className="text-sm text-[var(--text-main)]">{formatCurrencyBRL(cliente.lead.valor_pago)}</p>
            </div>
          )}
          {cliente.lead.observacoes && (
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)] mb-0.5">Observações</p>
              <p className="text-sm text-[var(--text-main)] whitespace-pre-wrap">{cliente.lead.observacoes}</p>
            </div>
          )}

          {proximo && (
            <div className="rounded-[8px] border border-[var(--border-card)] p-3 flex items-center gap-3">
              <CalendarCheck size={18} className="text-[var(--primary)] shrink-0" />
              <div>
                <p className="text-sm font-medium text-[var(--text-main)]">Próximo agendamento</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {proximo.procedimento_nome ?? 'Procedimento'} — {formatDateTimeBR(proximo.data_hora_inicio)}
                </p>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Histórico de procedimentos</p>
            {historico.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="Nenhum procedimento realizado" />
            ) : (
              <div className="flex flex-col gap-2">
                {historico.map(h => (
                  <div key={h.id} className="rounded-[8px] border border-[var(--border-card)] p-3">
                    <p className="text-sm font-medium text-[var(--text-main)]">{h.procedimento_nome ?? 'Procedimento'}</p>
                    <p className="text-xs text-[var(--text-muted)]">{formatDateTimeBR(h.data_hora_inicio)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            variant="secondary"
            icon={<Kanban size={16} />}
            onClick={() => navigate('/crm', { state: { leadId: cliente.lead.id } })}
          >
            Ver no CRM
          </Button>
        </div>
      )}
    </Drawer>
  )
}
