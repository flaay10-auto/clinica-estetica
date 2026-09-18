import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'
import { Plus, MessageCircle } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge, leadStatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { EmptyState } from '../components/ui/EmptyState'
import { LeadDrawer } from '../components/leads/LeadDrawer'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'
import { formatRelativeMinutes } from '../lib/format'
import type { Lead, LeadStatus } from '../types'

interface Column {
  status: LeadStatus
  label: string
  headerClass: string
}

const COLUMNS: Column[] = [
  { status: 'iniciou_atendimento', label: 'Iniciou o Atendimento', headerClass: 'bg-[var(--primary-light)] text-[var(--primary)]' },
  { status: 'conversando', label: 'Conversando', headerClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  { status: 'agendado', label: 'Agendado', headerClass: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  { status: 'compareceu', label: 'Compareceu', headerClass: 'bg-[var(--success)] text-white' },
  { status: 'cancelou_agendamento', label: 'Cancelou o Agendamento', headerClass: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  { status: 'follow_up', label: 'Follow Up', headerClass: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  { status: 'abandonou_conversa', label: 'Abandonou a Conversa', headerClass: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
]

const SELECT_COLUMNS =
  'id, nome_lead, whatsapp_lead, status, procedimento_interesse, minutos_ultima_mensagem, ultima_mensagem, inicio_atendimento'

export default function CRM() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [newLeadOpen, setNewLeadOpen] = useState(false)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [pendingMove, setPendingMove] = useState<{ leadId: string; from: LeadStatus } | null>(null)
  const toast = useToast()
  const location = useLocation()

  useEffect(() => {
    const state = location.state as { leadId?: string } | null
    if (state?.leadId) setSelectedLeadId(state.leadId)
  }, [location.state])

  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('leads_estetica')
      .select(SELECT_COLUMNS)
      .order('inicio_atendimento', { ascending: false })
    if (!error) setLeads((data as Lead[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    const channel = supabase
      .channel('crm_leads_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads_estetica' }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const grouped = useMemo(() => {
    const map: Record<LeadStatus, Lead[]> = {
      iniciou_atendimento: [],
      conversando: [],
      agendado: [],
      compareceu: [],
      cancelou_agendamento: [],
      follow_up: [],
      abandonou_conversa: [],
    }
    for (const lead of leads) {
      if (map[lead.status]) map[lead.status].push(lead)
    }
    return map
  }, [leads])

  async function commitStatusChange(leadId: string, status: LeadStatus, fromStatus: LeadStatus) {
    const { error } = await supabase.from('leads_estetica').update({ status }).eq('id', leadId)
    if (error) {
      setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, status: fromStatus } : l)))
      toast.error('Não foi possível mover o lead. Tente novamente.')
      return
    }
    toast.success('Lead atualizado.')
  }

  function handleDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result
    if (!destination) return
    if (destination.droppableId === source.droppableId && destination.index === source.index) return

    const toStatus = destination.droppableId as LeadStatus
    const fromStatus = source.droppableId as LeadStatus

    // Optimistic move
    setLeads(prev => prev.map(l => (l.id === draggableId ? { ...l, status: toStatus } : l)))

    if (toStatus === 'compareceu') {
      setPendingMove({ leadId: draggableId, from: fromStatus })
      return
    }

    if (toStatus !== fromStatus) {
      commitStatusChange(draggableId, toStatus, fromStatus)
    }
  }

  function confirmCompareceu() {
    if (!pendingMove) return
    commitStatusChange(pendingMove.leadId, 'compareceu', pendingMove.from)
    setPendingMove(null)
  }

  function cancelCompareceu() {
    if (!pendingMove) return
    setLeads(prev => prev.map(l => (l.id === pendingMove.leadId ? { ...l, status: pendingMove.from } : l)))
    setPendingMove(null)
  }

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-heading text-3xl text-[var(--text-main)]">CRM — Funil de Atendimento</h1>
        <Button icon={<Plus size={16} />} onClick={() => setNewLeadOpen(true)}>
          Novo lead
        </Button>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex-1 overflow-x-auto">
          <div className="flex gap-4 min-w-max pb-4">
            {COLUMNS.map(col => (
              <div key={col.status} className="w-72 shrink-0 flex flex-col">
                <div className={`rounded-[8px] px-3 py-2 mb-3 text-sm font-semibold flex items-center justify-between ${col.headerClass}`}>
                  <span>{col.label}</span>
                  <span>({loading ? '…' : grouped[col.status].length})</span>
                </div>

                <Droppable droppableId={col.status}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex flex-col gap-2 flex-1 min-h-[120px] rounded-[12px] p-1.5 transition-colors ${
                        snapshot.isDraggingOver ? 'bg-[var(--primary-light)]' : ''
                      }`}
                    >
                      {loading ? (
                        <>
                          <Skeleton className="h-24 w-full" />
                          <Skeleton className="h-24 w-full" />
                        </>
                      ) : (
                        grouped[col.status].map((lead, index) => (
                          <Draggable key={lead.id} draggableId={lead.id} index={index}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                onClick={() => setSelectedLeadId(lead.id)}
                                className={`transition-shadow ${dragSnapshot.isDragging ? 'shadow-modal rotate-1' : ''}`}
                              >
                                <Card padding="sm" className="cursor-pointer hover:border-[var(--primary)]">
                                  <p className="text-sm font-medium text-[var(--text-main)] truncate">
                                    {lead.nome_lead ?? 'Lead sem nome'}
                                  </p>
                                  <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
                                    <MessageCircle size={12} /> {lead.whatsapp_lead}
                                  </p>
                                  {lead.procedimento_interesse && (
                                    <p className="text-xs text-[var(--text-main)] mt-1.5 line-clamp-2">
                                      {lead.procedimento_interesse}
                                    </p>
                                  )}
                                  <div className="flex items-center justify-between mt-2.5">
                                    <span className="text-[11px] text-[var(--text-muted)]">
                                      {formatRelativeMinutes(lead.minutos_ultima_mensagem)}
                                    </span>
                                    <Badge variant={leadStatusBadge(lead.status).variant}>
                                      {leadStatusBadge(lead.status).label}
                                    </Badge>
                                  </div>
                                </Card>
                              </div>
                            )}
                          </Draggable>
                        ))
                      )}
                      {provided.placeholder}
                      {!loading && grouped[col.status].length === 0 && (
                        <div className="text-center text-xs text-[var(--text-muted)] py-6">Sem leads</div>
                      )}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </div>
      </DragDropContext>

      {!loading && leads.length === 0 && (
        <EmptyState icon={MessageCircle} title="Nenhum lead ainda" description="Novos leads aparecerão aqui automaticamente." />
      )}

      <NewLeadModal open={newLeadOpen} onClose={() => setNewLeadOpen(false)} onCreated={load} />

      <LeadDrawer
        leadId={selectedLeadId}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={updated => setLeads(prev => prev.map(l => (l.id === updated.id ? { ...l, ...updated } : l)))}
      />

      <ConfirmModal
        open={!!pendingMove}
        onClose={cancelCompareceu}
        onConfirm={confirmCompareceu}
        title="Confirmar comparecimento"
        message="Confirmar que este lead compareceu à clínica? Ele será promovido para Cliente."
        confirmLabel="Confirmar"
      />
    </div>
  )
}

interface NewLeadModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

function NewLeadModal({ open, onClose, onCreated }: NewLeadModalProps) {
  const [whatsapp, setWhatsapp] = useState('')
  const [nome, setNome] = useState('')
  const [procedimento, setProcedimento] = useState('')
  const [motivo, setMotivo] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  function reset() {
    setWhatsapp('')
    setNome('')
    setProcedimento('')
    setMotivo('')
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!whatsapp.trim()) {
      setError('Informe o WhatsApp do lead.')
      return
    }
    setSaving(true)
    const { error: insertError } = await supabase.from('leads_estetica').insert({
      whatsapp_lead: whatsapp.trim(),
      nome_lead: nome.trim() || null,
      procedimento_interesse: procedimento.trim() || null,
      motivo_contato: motivo.trim() || null,
      status: 'iniciou_atendimento',
      inicio_atendimento: new Date().toISOString(),
    })
    setSaving(false)
    if (insertError) {
      toast.error('Não foi possível criar o lead.')
      return
    }
    toast.success('Lead criado com sucesso.')
    reset()
    onCreated()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose() }} title="Novo lead">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input label="WhatsApp" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="(11) 99999-9999" error={error ?? undefined} />
        <Input label="Nome" value={nome} onChange={e => setNome(e.target.value)} />
        <Input label="Procedimento de interesse" value={procedimento} onChange={e => setProcedimento(e.target.value)} />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-main)]">Motivo do contato</label>
          <textarea
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            rows={3}
            className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => { reset(); onClose() }} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Criar lead
          </Button>
        </div>
      </form>
    </Modal>
  )
}
