import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Check, AlertTriangle } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { CodeBlock } from '../components/apidocs/CodeBlock'
import { supabase } from '../lib/supabase'
import { ENDPOINTS, METHOD_BADGE, type ParamRow, type ErrorRow } from '../lib/apiDocsData'

interface TokenOption {
  id: string
  label: string
}

interface AgendaOption {
  id: string
  nome: string
}

const BASE_URL = `${(import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, '')}/functions/v1`

function markAuto(value: string): string {
  return `§A§${value}§/A§`
}

function fillTemplate(template: string, tokenDisplay: string, agendaId: string): string {
  return template
    .split('{BASE_URL}')
    .join(markAuto(BASE_URL))
    .split('{TOKEN}')
    .join(markAuto(tokenDisplay))
    .split('{AGENDA_ID}')
    .join(markAuto(agendaId))
}

export default function DocumentacaoAPI() {
  const [tokens, setTokens] = useState<TokenOption[]>([])
  const [agendas, setAgendas] = useState<AgendaOption[]>([])
  const [selectedTokenId, setSelectedTokenId] = useState<string>('')
  const [selectedAgendaId, setSelectedAgendaId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string>(ENDPOINTS[0].id)
  const [baseUrlCopied, setBaseUrlCopied] = useState(false)

  useEffect(() => {
    async function load() {
      const [{ data: tokenData }, { data: agendaData }] = await Promise.all([
        supabase.from('api_tokens').select('id, label').eq('ativo', true),
        supabase.from('agendas').select('id, nome').eq('ativo', true),
      ])
      setTokens((tokenData as TokenOption[]) ?? [])
      setAgendas((agendaData as AgendaOption[]) ?? [])
      if (tokenData && tokenData.length > 0) setSelectedTokenId(tokenData[0].id)
      if (agendaData && agendaData.length > 0) setSelectedAgendaId(agendaData[0].id)
      setLoading(false)
    }
    load()
  }, [])

  const tokenDisplay = useMemo(() => {
    const token = tokens.find(t => t.id === selectedTokenId)
    if (!token) return 'SELECIONE_UM_TOKEN'
    return `•••••••••••••••••••• (${token.label})`
  }, [tokens, selectedTokenId])

  const agendaIdDisplay = useMemo(() => {
    return selectedAgendaId || 'SELECIONE_UMA_AGENDA'
  }, [selectedAgendaId])

  // Smooth scroll + IntersectionObserver para item ativo
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id)
          }
        }
      },
      { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    )

    for (const id of ENDPOINTS.map(e => e.id)) {
      const el = sectionRefs.current[id]
      if (el) observer.observe(el)
    }

    return () => observer.disconnect()
  }, [])

  function scrollTo(id: string) {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function copyBaseUrl() {
    try {
      await navigator.clipboard.writeText(BASE_URL)
      setBaseUrlCopied(true)
      setTimeout(() => setBaseUrlCopied(false), 2000)
    } catch {
      // ignora
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text-main)]">Documentação da API</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Use os endpoints abaixo para integrar seu agente de IA e N8N com o sistema de agendamento da clínica.
        </p>
      </div>

      <Card className="border-[var(--primary)] bg-[var(--primary-light)]">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-main)]">Token ativo</label>
            {!loading && tokens.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Nenhum token ativo encontrado. Crie um token em Configurações → Token de API.
              </p>
            ) : (
              <select
                value={selectedTokenId}
                onChange={e => setSelectedTokenId(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                {tokens.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-main)]">Agenda</label>
            {!loading && agendas.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Nenhuma agenda ativa encontrada.</p>
            ) : (
              <select
                value={selectedAgendaId}
                onChange={e => setSelectedAgendaId(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                {agendas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-main)]">Base URL</label>
            <div className="flex items-center gap-2 rounded-[8px] border border-[var(--border-card)] px-3 py-2 bg-[var(--bg-card)]">
              <span className="text-sm text-[var(--text-main)] truncate flex-1">{BASE_URL}</span>
              <button onClick={copyBaseUrl} className="text-[var(--text-muted)] hover:text-[var(--primary)] shrink-0">
                {baseUrlCopied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 mt-4 pt-4 border-t border-[var(--border-card)]">
          <AlertTriangle size={14} className="text-[var(--primary)] shrink-0 mt-0.5" />
          <p className="text-xs text-[var(--text-muted)]">
            O token real não é exibido por segurança. Copie o cURL e substitua pelo token completo gerado em
            Configurações → Token de API.
          </p>
        </div>
      </Card>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <nav className="hidden lg:flex flex-col gap-1 w-56 shrink-0 sticky top-6">
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide px-3 mb-1">Endpoints</p>
          {ENDPOINTS.map(ep => (
            <button
              key={ep.id}
              onClick={() => scrollTo(ep.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-[8px] text-sm text-left transition-colors ${
                activeId === ep.id
                  ? 'bg-[var(--primary-light)] text-[var(--primary)] font-medium'
                  : 'text-[var(--text-muted)] hover:bg-[var(--primary-light)] hover:text-[var(--text-main)]'
              }`}
            >
              <Badge variant={METHOD_BADGE[ep.method]} className="shrink-0 text-[10px]">
                {ep.method}
              </Badge>
              <span className="truncate">{ep.titulo}</span>
            </button>
          ))}
        </nav>

        <div className="flex-1 flex flex-col gap-8 min-w-0">
          {ENDPOINTS.map(ep => (
            <section
              key={ep.id}
              id={ep.id}
              ref={el => {
                sectionRefs.current[ep.id] = el
              }}
              className="scroll-mt-6"
            >
              <Card className="flex flex-col gap-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={METHOD_BADGE[ep.method]}>{ep.method}</Badge>
                    <h2 className="font-heading text-xl text-[var(--text-main)]">{ep.titulo}</h2>
                  </div>
                  <p className="text-sm text-[var(--text-muted)]">{ep.descricao}</p>
                </div>

                {ep.variants ? (
                  ep.variants.map((variant, vi) => (
                    <div key={vi} className="flex flex-col gap-4 pt-4 border-t border-[var(--border-card)] first:border-t-0 first:pt-0">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-main)] mb-1">{variant.titulo}</h3>
                        <p className="text-xs text-[var(--text-muted)]">{variant.descricao}</p>
                      </div>
                      <ParamsTable rows={variant.params} />
                      <CodeBlock code={fillTemplate(variant.curl, tokenDisplay, agendaIdDisplay)} />
                      <div>
                        <p className="text-xs font-medium text-[var(--text-muted)] mb-1.5">{variant.respostaLabel}</p>
                        <CodeBlock code={variant.resposta} />
                      </div>
                    </div>
                  ))
                ) : (
                  <>
                    <ParamsTable rows={ep.params ?? []} />
                    <CodeBlock code={fillTemplate(ep.curl ?? '', tokenDisplay, agendaIdDisplay)} />
                    <div>
                      <p className="text-xs font-medium text-[var(--text-muted)] mb-1.5">{ep.respostaLabel}</p>
                      <CodeBlock code={ep.resposta ?? ''} />
                    </div>
                  </>
                )}

                <ErrorsTable rows={ep.errors} />
              </Card>
            </section>
          ))}

          {!loading && tokens.length === 0 && agendas.length === 0 && (
            <EmptyState
              icon={AlertTriangle}
              title="Configure um token e uma agenda"
              description="Os cURLs acima usam valores de exemplo até que um token e uma agenda ativos existam no sistema."
            />
          )}
        </div>
      </div>
    </div>
  )
}

function ParamsTable({ rows }: { rows: ParamRow[] }) {
  return (
    <div className="overflow-x-auto rounded-[8px] border border-[var(--border-card)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-[var(--text-muted)] bg-[var(--primary-light)]">
            <th className="px-3 py-2 font-medium">Campo</th>
            <th className="px-3 py-2 font-medium">Tipo / Onde</th>
            <th className="px-3 py-2 font-medium">Obrigatório</th>
            <th className="px-3 py-2 font-medium">Descrição</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-card)]">
          {rows.map(row => (
            <tr key={row.campo}>
              <td className="px-3 py-2 font-mono text-xs text-[var(--text-main)]">{row.campo}</td>
              <td className="px-3 py-2 text-[var(--text-muted)]">{row.coluna2}</td>
              <td className="px-3 py-2 text-[var(--text-muted)]">{row.obrigatorio}</td>
              <td className="px-3 py-2 text-[var(--text-muted)]">{row.descricao}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ErrorsTable({ rows }: { rows: ErrorRow[] }) {
  return (
    <div>
      <p className="text-xs font-medium text-[var(--text-muted)] mb-1.5">Situações e erros possíveis</p>
      <div className="overflow-x-auto rounded-[8px] border border-[var(--border-card)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-[var(--text-muted)] bg-[var(--primary-light)]">
              <th className="px-3 py-2 font-medium">HTTP</th>
              <th className="px-3 py-2 font-medium">situacao</th>
              <th className="px-3 py-2 font-medium">Motivo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-card)]">
            {rows.map((row, i) => (
              <tr key={i}>
                <td className="px-3 py-2 font-mono text-xs text-[var(--text-main)]">{row.http}</td>
                <td className="px-3 py-2 font-mono text-xs text-[var(--text-main)]">{row.situacao}</td>
                <td className="px-3 py-2 text-[var(--text-muted)]">{row.motivo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
