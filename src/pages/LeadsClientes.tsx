import React, { useEffect, useMemo, useState } from 'react'
import { UserSearch, UserCheck, Search } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge, leadStatusBadge } from '../components/ui/Badge'
import { Skeleton } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { Pagination } from '../components/ui/Pagination'
import { DateRangeFilter } from '../components/ui/DateRangeFilter'
import { ExportButtons } from '../components/ui/ExportButtons'
import type { ExportColumn } from '../lib/exportData'
import { LeadDrawer } from '../components/leads/LeadDrawer'
import { ClienteDrawer } from '../components/leads/ClienteDrawer'
import { useDateFilter } from '../lib/useDateFilter'
import { supabase } from '../lib/supabase'
import { formatDateTimeBR, formatRelativeMinutes, formatDateBR } from '../lib/format'
import type { Lead, Cliente } from '../types'

type Tab = 'leads' | 'clientes'
const PAGE_SIZE = 20

const leadColumns: ExportColumn<Lead>[] = [
  { header: 'Nome', value: l => l.nome_lead ?? 'Sem nome' },
  { header: 'WhatsApp', value: l => l.whatsapp_lead },
  { header: 'Procedimento', value: l => l.procedimento_interesse },
  { header: 'Status', value: l => leadStatusBadge(l.status).label },
  { header: 'Última mensagem', value: l => formatRelativeMinutes_(l.ultima_mensagem) },
  { header: 'Agendamento', value: l => formatDateTimeBR(l.data_agendamento) },
  { header: 'Iniciou em', value: l => formatDateTimeBR(l.inicio_atendimento) },
]

const clienteColumns: ExportColumn<ClienteRow>[] = [
  { header: 'Nome', value: c => c.lead.nome_lead ?? 'Sem nome' },
  { header: 'WhatsApp', value: c => c.lead.whatsapp_lead },
  { header: 'Procedimentos realizados', value: c => c.procedimentosRealizados },
  { header: 'Próximo agendamento', value: c => formatDateTimeBR(c.proximoAgendamento) },
  { header: 'Cliente desde', value: c => formatDateBR(c.data_primeira_visita) },
]

interface ClienteRow extends Cliente {
  lead: Lead
  procedimentosRealizados: number
  proximoAgendamento: string | null
}

export default function LeadsClientes() {
  const [tab, setTab] = useState<Tab>('leads')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [selectedClienteId, setSelectedClienteId] = useState<string | null>(null)

  const filter = useDateFilter('hoje')

  const [leads, setLeads] = useState<Lead[]>([])
  const [clientes, setClientes] = useState<ClienteRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setPage(1)
  }, [tab, search, filter.range.startISO, filter.range.endISO])

  useEffect(() => {
    let cancelled = false

    async function loadLeads() {
      const { data: clientLinks } = await supabase.from('clientes_estetica').select('lead_id')
      const excludeIds = (clientLinks ?? []).map(c => c.lead_id)

      let query = supabase
        .from('leads_estetica')
        .select(
          'id, nome_lead, whatsapp_lead, status, procedimento_interesse, ultima_mensagem, data_agendamento, inicio_atendimento'
        )
        .gte('inicio_atendimento', filter.range.startISO)
        .lte('inicio_atendimento', filter.range.endISO)
        .order('inicio_atendimento', { ascending: false })

      if (excludeIds.length > 0) {
        query = query.not('id', 'in', `(${excludeIds.join(',')})`)
      }

      const { data } = await query
      if (!cancelled) setLeads((data as Lead[]) ?? [])
    }

    async function loadClientes() {
      const { data: clientesData } = await supabase
        .from('clientes_estetica')
        .select('*, lead:leads_estetica(id, nome_lead, whatsapp_lead, status)')
        .gte('created_at', filter.range.startISO)
        .lte('created_at', filter.range.endISO)
        .order('created_at', { ascending: false })

      const rows = (clientesData as unknown as (Cliente & { lead: Lead })[]) ?? []
      const leadIds = rows.map(r => r.lead_id)

      let procedimentosMap: Record<string, number> = {}
      let proximoMap: Record<string, string> = {}

      if (leadIds.length > 0) {
        const { data: realizados } = await supabase
          .from('agendamentos_estetica')
          .select('lead_id')
          .eq('status', 'compareceu')
          .in('lead_id', leadIds)

        for (const r of realizados ?? []) {
          const key = (r as any).lead_id as string
          procedimentosMap[key] = (procedimentosMap[key] ?? 0) + 1
        }

        const { data: proximos } = await supabase
          .from('agendamentos_estetica')
          .select('lead_id, data_hora_inicio')
          .in('lead_id', leadIds)
          .neq('status', 'cancelado')
          .gte('data_hora_inicio', new Date().toISOString())
          .order('data_hora_inicio', { ascending: true })

        for (const p of proximos ?? []) {
          const key = (p as any).lead_id as string
          if (!proximoMap[key]) proximoMap[key] = (p as any).data_hora_inicio
        }
      }

      const enriched: ClienteRow[] = rows.map(r => ({
        ...r,
        procedimentosRealizados: procedimentosMap[r.lead_id] ?? 0,
        proximoAgendamento: proximoMap[r.lead_id] ?? null,
      }))

      if (!cancelled) setClientes(enriched)
    }

    setLoading(true)
    Promise.all([loadLeads(), loadClientes()]).finally(() => {
      if (!cancelled) setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [filter.range.startISO, filter.range.endISO])

  const filteredLeads = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return leads
    return leads.filter(
      l => (l.nome_lead ?? '').toLowerCase().includes(term) || l.whatsapp_lead.toLowerCase().includes(term)
    )
  }, [leads, search])

  const filteredClientes = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return clientes
    return clientes.filter(
      c =>
        (c.lead.nome_lead ?? '').toLowerCase().includes(term) ||
        c.lead.whatsapp_lead.toLowerCase().includes(term)
    )
  }, [clientes, search])

  const periodo = `Período: ${formatDateBR(filter.range.startISO)} a ${formatDateBR(filter.range.endISO)}`
  const pagedLeads = filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pagedClientes = filteredClientes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-3xl text-[var(--text-main)]">Leads & Clientes</h1>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card padding="sm" className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-[var(--primary-light)] flex items-center justify-center shrink-0">
            <UserSearch size={18} className="text-[var(--primary)]" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-main)]">Lead</p>
            <p className="text-xs text-[var(--text-muted)]">Entrou em contato, ainda não compareceu.</p>
          </div>
        </Card>
        <Card padding="sm" className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
            <UserCheck size={18} className="text-[var(--success)]" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-main)]">Cliente</p>
            <p className="text-xs text-[var(--text-muted)]">Agendou e compareceu pelo menos uma vez.</p>
          </div>
        </Card>
      </div>

      <DateRangeFilter filter={filter} />

      <div className="flex gap-1 border-b border-[var(--border-card)]">
        <TabButton active={tab === 'leads'} onClick={() => setTab('leads')}>
          Leads
        </TabButton>
        <TabButton active={tab === 'clientes'} onClick={() => setTab('clientes')}>
          Clientes
        </TabButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nome ou WhatsApp"
            className="w-full rounded-[8px] border border-[var(--border-card)] pl-9 pr-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        {tab === 'leads' ? (
          <ExportButtons
            filename="leads"
            title="Leads"
            subtitle={periodo}
            columns={leadColumns}
            rows={filteredLeads}
          />
        ) : (
          <ExportButtons
            filename="clientes"
            title="Clientes"
            subtitle={periodo}
            columns={clienteColumns}
            rows={filteredClientes}
          />
        )}
      </div>

      <Card padding="none" className="overflow-hidden">
        {tab === 'leads' ? (
          <LeadsTable loading={loading} rows={pagedLeads} onRowClick={id => setSelectedLeadId(id)} />
        ) : (
          <ClientesTable loading={loading} rows={pagedClientes} onRowClick={id => setSelectedClienteId(id)} />
        )}
        <div className="px-4">
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={tab === 'leads' ? filteredLeads.length : filteredClientes.length}
            onPageChange={setPage}
          />
        </div>
      </Card>

      <LeadDrawer leadId={selectedLeadId} onClose={() => setSelectedLeadId(null)} />
      <ClienteDrawer clienteId={selectedClienteId} onClose={() => setSelectedClienteId(null)} />
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active
          ? 'border-[var(--primary)] text-[var(--primary)]'
          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
      }`}
    >
      {children}
    </button>
  )
}

function TableSkeleton({ cols }: { cols: number }) {
  return (
    <>
      {[...Array(5)].map((_, i) => (
        <tr key={i}>
          {[...Array(cols)].map((_, j) => (
            <td key={j} className="px-4 py-3">
              <Skeleton className="h-4 w-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

function LeadsTable({
  loading,
  rows,
  onRowClick,
}: {
  loading: boolean
  rows: Lead[]
  onRowClick: (id: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-[var(--text-muted)] border-b border-[var(--border-card)]">
            <th className="px-4 py-3 font-medium">Nome</th>
            <th className="px-4 py-3 font-medium">WhatsApp</th>
            <th className="px-4 py-3 font-medium">Procedimento</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Última mensagem</th>
            <th className="px-4 py-3 font-medium">Agendamento</th>
            <th className="px-4 py-3 font-medium">Iniciou em</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-card)]">
          {loading ? (
            <TableSkeleton cols={7} />
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <EmptyState icon={UserSearch} title="Nenhum lead encontrado" description="Ajuste o período ou a busca." />
              </td>
            </tr>
          ) : (
            rows.map(lead => (
              <tr
                key={lead.id}
                onClick={() => onRowClick(lead.id)}
                className="cursor-pointer hover:bg-[var(--primary-light)] transition-colors"
              >
                <td className="px-4 py-3 text-[var(--text-main)] font-medium">{lead.nome_lead ?? 'Sem nome'}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{lead.whatsapp_lead}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{lead.procedimento_interesse ?? '—'}</td>
                <td className="px-4 py-3">
                  <Badge variant={leadStatusBadge(lead.status).variant}>{leadStatusBadge(lead.status).label}</Badge>
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{formatRelativeMinutes_(lead.ultima_mensagem)}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">
                  {lead.data_agendamento ? formatDateTimeBR(lead.data_agendamento) : '—'}
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateTimeBR(lead.inicio_atendimento)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

function formatRelativeMinutes_(iso: string | null) {
  if (!iso) return '—'
  const minutos = (Date.now() - new Date(iso).getTime()) / 60000
  return formatRelativeMinutes(minutos)
}

function ClientesTable({
  loading,
  rows,
  onRowClick,
}: {
  loading: boolean
  rows: ClienteRow[]
  onRowClick: (id: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-[var(--text-muted)] border-b border-[var(--border-card)]">
            <th className="px-4 py-3 font-medium">Nome</th>
            <th className="px-4 py-3 font-medium">WhatsApp</th>
            <th className="px-4 py-3 font-medium">Procedimentos realizados</th>
            <th className="px-4 py-3 font-medium">Próximo agendamento</th>
            <th className="px-4 py-3 font-medium">Cliente desde</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-card)]">
          {loading ? (
            <TableSkeleton cols={5} />
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={5}>
                <EmptyState icon={UserCheck} title="Nenhum cliente encontrado" description="Ajuste o período ou a busca." />
              </td>
            </tr>
          ) : (
            rows.map(cliente => (
              <tr
                key={cliente.id}
                onClick={() => onRowClick(cliente.id)}
                className="cursor-pointer hover:bg-[var(--primary-light)] transition-colors"
              >
                <td className="px-4 py-3 text-[var(--text-main)] font-medium">{cliente.lead.nome_lead ?? 'Sem nome'}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{cliente.lead.whatsapp_lead}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{cliente.procedimentosRealizados}</td>
                <td className="px-4 py-3 text-[var(--text-muted)]">
                  {cliente.proximoAgendamento ? formatDateTimeBR(cliente.proximoAgendamento) : '—'}
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">{formatDateBR(cliente.data_primeira_visita)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
