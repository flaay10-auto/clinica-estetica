import React, { useEffect, useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { CalendarClock, Users, Percent, Bot, Clock } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge, agendamentoStatusBadge } from '../components/ui/Badge'
import { Skeleton } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { DateRangeFilter } from '../components/ui/DateRangeFilter'
import { useDateFilter } from '../lib/useDateFilter'
import { supabase } from '../lib/supabase'
import { useClinic } from '../contexts/ClinicContext'
import { addDaysSP, dateKeySP, weekdaySP } from '../lib/dateRange'
import { isWithinBusinessHours, formatBusinessHoursSummary } from '../lib/businessHours'
import { formatShortDateBR, formatTimeBR } from '../lib/format'
import type { Agendamento, Lead } from '../types'

const WEEKDAYS: { key: string; label: string }[] = [
  { key: 'segunda', label: 'Seg' },
  { key: 'terca', label: 'Ter' },
  { key: 'quarta', label: 'Qua' },
  { key: 'quinta', label: 'Qui' },
  { key: 'sexta', label: 'Sex' },
  { key: 'sabado', label: 'Sáb' },
  { key: 'domingo', label: 'Dom' },
]

interface Metrics {
  agendamentos: number
  leads: number
}

export default function Dashboard() {
  const filter = useDateFilter('hoje')
  const { hours } = useClinic()

  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<Metrics>({ agendamentos: 0, leads: 0 })
  const [leadsInRange, setLeadsInRange] = useState<Pick<Lead, 'inicio_atendimento'>[]>([])
  const [proximos, setProximos] = useState<(Agendamento & { agenda?: { nome: string; cor: string } })[]>([])

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    async function run() {
      const { startISO, endISO } = filter.range

      const [agendCount, leadsCount, leadsData, proximosData] = await Promise.all([
        supabase
          .from('agendamentos_estetica')
          .select('id', { count: 'exact', head: true })
          .gte('data_hora_inicio', startISO)
          .lte('data_hora_inicio', endISO),
        supabase
          .from('leads_estetica')
          .select('id', { count: 'exact', head: true })
          .gte('inicio_atendimento', startISO)
          .lte('inicio_atendimento', endISO),
        supabase
          .from('leads_estetica')
          .select('inicio_atendimento')
          .gte('inicio_atendimento', startISO)
          .lte('inicio_atendimento', endISO),
        supabase
          .from('agendamentos_estetica')
          .select('*, agenda:agendas(nome, cor)')
          .gte('data_hora_inicio', new Date().toISOString())
          .neq('status', 'cancelado')
          .order('data_hora_inicio', { ascending: true })
          .limit(5),
      ])

      if (cancelled) return

      setMetrics({
        agendamentos: agendCount.count ?? 0,
        leads: leadsCount.count ?? 0,
      })
      setLeadsInRange((leadsData.data as Pick<Lead, 'inicio_atendimento'>[]) ?? [])
      setProximos((proximosData.data as unknown as (Agendamento & { agenda?: { nome: string; cor: string } })[]) ?? [])

      setLoading(false)
    }

    run()
    return () => {
      cancelled = true
    }
  }, [filter.range.startISO, filter.range.endISO])

  // Gráfico 1 — atendimentos por dia
  const dailyData = useMemo(() => {
    const { startDate, endDate } = filter.range
    const counts = new Map<string, number>()
    let cursor = startDate
    while (cursor <= endDate) {
      counts.set(cursor, 0)
      cursor = addDaysSP(cursor, 1)
    }
    for (const l of leadsInRange) {
      const key = dateKeySP(l.inicio_atendimento)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...counts.entries()].map(([date, total]) => ({ date, total, label: formatShortDateBR(`${date}T12:00:00-03:00`) }))
  }, [leadsInRange, filter.range])

  // Gráfico 2 — dias da semana
  const weekdayData = useMemo(() => {
    const counts = new Map<string, number>(WEEKDAYS.map(w => [w.key, 0]))
    for (const l of leadsInRange) {
      const dia = weekdaySP(dateKeySP(l.inicio_atendimento))
      counts.set(dia, (counts.get(dia) ?? 0) + 1)
    }
    return WEEKDAYS.map(w => ({ label: w.label, total: counts.get(w.key) ?? 0 }))
  }, [leadsInRange])

  // Gráfico 3 — dentro/fora do horário
  const { dentro, fora } = useMemo(() => {
    let d = 0
    let f = 0
    for (const l of leadsInRange) {
      if (isWithinBusinessHours(l.inicio_atendimento, hours)) d++
      else f++
    }
    return { dentro: d, fora: f }
  }, [leadsInRange, hours])

  const pieData = [
    { name: 'Dentro do horário', value: dentro, color: 'var(--success)' },
    { name: 'Fora do horário', value: fora, color: 'var(--warning)' },
  ]

  const taxaConversao = metrics.leads > 0 ? (metrics.agendamentos / metrics.leads) * 100 : 0

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-3xl text-[var(--text-main)]">Dashboard</h1>

      <Card>
        <DateRangeFilter filter={filter} />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard icon={Users} label="Leads" value={metrics.leads} loading={loading} />
        <MetricCard icon={CalendarClock} label="Agendamentos" value={metrics.agendamentos} loading={loading} />
        <MetricCard icon={Percent} label="Taxa de conversão" value={`${taxaConversao.toFixed(1)}%`} loading={loading} />
      </div>

      <Card>
        <ChartHeader title="Atendimentos no WhatsApp" subtitle="Total de leads atendidos pelo agente de IA por dia no período selecionado" />
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-card)" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: 8, fontSize: 13 }}
                labelStyle={{ color: 'var(--text-main)' }}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--primary)"
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--primary)' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <div className="grid lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3">
          <ChartHeader title="Dias com mais movimento" subtitle="Veja em quais dias da semana sua clínica recebe mais contatos" />
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weekdayData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-card)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: 8, fontSize: 13 }}
                />
                <Bar dataKey="total" fill="var(--primary)" fillOpacity={0.35} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="lg:col-span-2 flex flex-col">
          <ChartHeader title="Horário dos contatos" subtitle="Quantos leads chegaram dentro e fora do seu horário de funcionamento" />
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={2}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: 8, fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 text-sm mt-1">
                <span className="flex items-center gap-1.5 text-[var(--text-main)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--success)]" /> {dentro} dentro
                </span>
                <span className="flex items-center gap-1.5 text-[var(--text-main)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--warning)]" /> {fora} fora
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-3 pt-3 border-t border-[var(--border-card)] flex items-center gap-1.5">
                <Clock size={12} /> Horário considerado: {formatBusinessHoursSummary(hours)}
              </p>
            </>
          )}
        </Card>
      </div>

      {!loading && fora > 0 && (
        <Card className="border-l-4 border-l-[var(--primary)] bg-[var(--primary-light)] flex items-start gap-3">
          <Bot size={22} className="text-[var(--primary)] shrink-0 mt-0.5" />
          <p className="text-sm text-[var(--text-main)]">
            <strong>{fora}</strong> pessoas tentaram falar com sua clínica fora do horário de atendimento. Sem o
            agente de IA no WhatsApp, esses contatos teriam ido embora sem resposta — e provavelmente procurado a
            concorrência.
          </p>
        </Card>
      )}

      <Card>
        <h3 className="font-heading text-lg text-[var(--text-main)] mb-4">Próximos agendamentos</h3>
        {loading ? (
          <div className="flex flex-col gap-2">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : proximos.length === 0 ? (
          <EmptyState icon={CalendarClock} title="Nenhum agendamento futuro" description="Novos agendamentos aparecerão aqui." />
        ) : (
          <div className="flex flex-col divide-y divide-[var(--border-card)]">
            {proximos.map(a => (
              <div key={a.id} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-main)] truncate">{a.nome_lead ?? 'Sem nome'}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {a.procedimento_nome ?? 'Procedimento'} · {a.agenda?.nome ?? 'Agenda'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-[var(--text-main)]">
                    {formatShortDateBR(a.data_hora_inicio)} · {formatTimeBR(a.data_hora_inicio)}
                  </p>
                  <Badge variant={agendamentoStatusBadge(a.status).variant}>{agendamentoStatusBadge(a.status).label}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function ChartHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-heading text-lg text-[var(--text-main)]">{title}</h3>
      <p className="text-xs text-[var(--text-muted)]">{subtitle}</p>
    </div>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: React.ElementType
  label: string
  value: number | string
  loading: boolean
}) {
  return (
    <Card padding="sm" className="flex flex-col gap-2">
      <div className="w-8 h-8 rounded-full bg-[var(--primary-light)] flex items-center justify-center">
        <Icon size={16} className="text-[var(--primary)]" strokeWidth={1.5} />
      </div>
      {loading ? (
        <Skeleton className="h-9 w-16" />
      ) : (
        <span className="font-heading text-[36px] leading-none text-[var(--text-main)]">{value}</span>
      )}
      <span className="text-xs text-[var(--text-muted)]">{label}</span>
    </Card>
  )
}
