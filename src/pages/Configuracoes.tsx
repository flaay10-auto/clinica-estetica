import { useEffect, useState } from 'react'
import { Building2, Clock, KeyRound, Plus, Power, ShieldAlert } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { NovoTokenModal } from '../components/settings/NovoTokenModal'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { formatDateBR } from '../lib/format'
import { DIA_ORDER, DIA_LABEL } from '../lib/dias'
import type { ApiToken, ClinicConfig, ClinicHours, DiaSemana } from '../types'

type HoursForm = Record<DiaSemana, { aberto: boolean; hora_inicio: string; hora_fim: string; id: string | null }>

function buildHoursForm(rows: ClinicHours[]): HoursForm {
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
  return form
}

export default function Configuracoes() {
  const { role } = useAuth()
  const toast = useToast()
  const isAdmin = role === 'admin'

  // ── Dados da clínica ──────────────────────────────────────────────
  const [clinicLoading, setClinicLoading] = useState(true)
  const [nome, setNome] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [savingClinic, setSavingClinic] = useState(false)

  // ── Horário de funcionamento ──────────────────────────────────────
  const [hours, setHours] = useState<HoursForm | null>(null)
  const [savingHours, setSavingHours] = useState(false)

  // ── Tokens de API ─────────────────────────────────────────────────
  const [tokens, setTokens] = useState<ApiToken[]>([])
  const [tokensLoading, setTokensLoading] = useState(true)
  const [novoTokenOpen, setNovoTokenOpen] = useState(false)
  const [toggleTarget, setToggleTarget] = useState<ApiToken | null>(null)
  const [toggling, setToggling] = useState(false)

  async function loadClinic() {
    setClinicLoading(true)
    const { data } = await supabase.from('clinic_config').select('*').eq('id', 1).single()
    const clinic = data as ClinicConfig | null
    setNome(clinic?.nome ?? '')
    setLogoUrl(clinic?.logo_url ?? '')
    setClinicLoading(false)
  }

  async function loadHours() {
    const { data } = await supabase.from('clinic_hours').select('*')
    setHours(buildHoursForm((data as ClinicHours[]) ?? []))
  }

  async function loadTokens() {
    setTokensLoading(true)
    const { data } = await supabase
      .from('api_tokens')
      .select('id, label, token_hash, ativo, created_by, created_at')
      .order('created_at', { ascending: false })
    setTokens((data as ApiToken[]) ?? [])
    setTokensLoading(false)
  }

  useEffect(() => {
    if (!isAdmin) return
    loadClinic()
    loadHours()
    loadTokens()
  }, [isAdmin])

  async function handleSaveClinic(e: React.FormEvent) {
    e.preventDefault()
    setSavingClinic(true)
    const { error } = await supabase
      .from('clinic_config')
      .update({ nome: nome.trim(), logo_url: logoUrl.trim() || null })
      .eq('id', 1)
    setSavingClinic(false)
    if (error) {
      toast.error('Não foi possível salvar os dados da clínica.')
      return
    }
    toast.success('Dados da clínica atualizados.')
  }

  async function handleSaveHours() {
    if (!hours) return
    setSavingHours(true)

    const results = await Promise.all(
      DIA_ORDER.map(dia => {
        const h = hours[dia]
        const payload = {
          dia,
          aberto: h.aberto,
          hora_inicio: h.aberto ? h.hora_inicio : null,
          hora_fim: h.aberto ? h.hora_fim : null,
        }
        return h.id
          ? supabase.from('clinic_hours').update(payload).eq('id', h.id)
          : supabase.from('clinic_hours').insert(payload)
      })
    )

    setSavingHours(false)
    if (results.some(r => r.error)) {
      toast.error('Não foi possível salvar o horário de funcionamento.')
      return
    }
    toast.success('Horário de funcionamento atualizado.')
    loadHours()
  }

  async function handleToggleToken() {
    if (!toggleTarget) return
    setToggling(true)
    const { error } = await supabase
      .from('api_tokens')
      .update({ ativo: !toggleTarget.ativo })
      .eq('id', toggleTarget.id)
    setToggling(false)
    setToggleTarget(null)
    if (error) {
      toast.error('Não foi possível atualizar o token.')
      return
    }
    toast.success(toggleTarget.ativo ? 'Token desativado.' : 'Token reativado.')
    loadTokens()
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-heading text-3xl text-[var(--text-main)]">Configurações</h1>
        </div>
        <Card>
          <EmptyState
            icon={ShieldAlert}
            title="Acesso restrito"
            description="Esta área é exclusiva para administradores da clínica."
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text-main)]">Configurações</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Dados da clínica, horário de funcionamento e tokens de integração da API.
        </p>
      </div>

      {/* Dados da clínica */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Building2 size={18} className="text-[var(--primary)]" />
          <h2 className="font-heading text-xl text-[var(--text-main)]">Dados da clínica</h2>
        </div>

        {clinicLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <form onSubmit={handleSaveClinic} className="flex flex-col gap-4 max-w-lg">
            <Input label="Nome da clínica" value={nome} onChange={e => setNome(e.target.value)} />
            <Input
              label="URL do logo"
              placeholder="https://…"
              value={logoUrl}
              onChange={e => setLogoUrl(e.target.value)}
              hint="Opcional. Deixe em branco para exibir só o nome na barra lateral."
            />
            <div className="flex justify-end">
              <Button type="submit" loading={savingClinic}>
                Salvar
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Horário de funcionamento */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-[var(--primary)]" />
          <h2 className="font-heading text-xl text-[var(--text-main)]">Horário de funcionamento</h2>
        </div>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Usado para indicar se a clínica está aberta agora no Dashboard. Não afeta os horários de
          cada agenda individualmente — isso fica em Agenda → editar agenda.
        </p>

        {!hours ? (
          <div className="flex flex-col gap-2">
            {[...Array(7)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              {DIA_ORDER.map(dia => (
                <div key={dia} className="flex items-center gap-3">
                  <label className="flex items-center gap-2 w-28 shrink-0 text-sm text-[var(--text-main)]">
                    <input
                      type="checkbox"
                      checked={hours[dia].aberto}
                      onChange={e =>
                        setHours({ ...hours, [dia]: { ...hours[dia], aberto: e.target.checked } })
                      }
                      className="accent-[var(--primary)]"
                    />
                    {DIA_LABEL[dia]}
                  </label>
                  <input
                    type="time"
                    value={hours[dia].hora_inicio}
                    disabled={!hours[dia].aberto}
                    onChange={e =>
                      setHours({ ...hours, [dia]: { ...hours[dia], hora_inicio: e.target.value } })
                    }
                    className="rounded-[8px] border border-[var(--border-card)] px-2 py-1.5 text-sm bg-[var(--bg-card)] text-[var(--text-main)] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                  <span className="text-[var(--text-muted)] text-sm">até</span>
                  <input
                    type="time"
                    value={hours[dia].hora_fim}
                    disabled={!hours[dia].aberto}
                    onChange={e =>
                      setHours({ ...hours, [dia]: { ...hours[dia], hora_fim: e.target.value } })
                    }
                    className="rounded-[8px] border border-[var(--border-card)] px-2 py-1.5 text-sm bg-[var(--bg-card)] text-[var(--text-main)] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={handleSaveHours} loading={savingHours}>
                Salvar horário
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Tokens de API */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-[var(--primary)]" />
            <h2 className="font-heading text-xl text-[var(--text-main)]">Tokens de API</h2>
          </div>
          <Button icon={<Plus size={16} />} onClick={() => setNovoTokenOpen(true)}>
            Novo token
          </Button>
        </div>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Usados pelo n8n/Chatwoot para autenticar chamadas à API de agendamento (ver
          Documentação da API). O valor do token só é mostrado uma vez, no momento da criação.
        </p>

        {tokensLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : tokens.length === 0 ? (
          <EmptyState icon={KeyRound} title="Nenhum token criado" description="Crie um token para liberar o acesso da sua automação à API." />
        ) : (
          <div className="flex flex-col gap-2">
            {tokens.map(token => (
              <div
                key={token.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border-card)] px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-sm font-medium text-[var(--text-main)] truncate">{token.label}</span>
                  <Badge variant={token.ativo ? 'success' : 'neutral'}>
                    {token.ativo ? 'Ativo' : 'Desativado'}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[var(--text-muted)]">
                    criado em {formatDateBR(token.created_at)}
                  </span>
                  <Button
                    variant={token.ativo ? 'ghost' : 'secondary'}
                    size="sm"
                    icon={<Power size={14} />}
                    onClick={() => setToggleTarget(token)}
                  >
                    {token.ativo ? 'Desativar' : 'Reativar'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <NovoTokenModal open={novoTokenOpen} onClose={() => setNovoTokenOpen(false)} onCreated={loadTokens} />

      <ConfirmModal
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleToken}
        title={toggleTarget?.ativo ? 'Desativar token' : 'Reativar token'}
        message={
          toggleTarget?.ativo
            ? `Tem certeza que deseja desativar o token "${toggleTarget?.label}"? Qualquer integração usando esse valor para de funcionar imediatamente.`
            : `Reativar o token "${toggleTarget?.label}"? Ele voltará a autenticar chamadas à API.`
        }
        confirmLabel={toggleTarget?.ativo ? 'Desativar' : 'Reativar'}
        variant={toggleTarget?.ativo ? 'danger' : 'primary'}
        loading={toggling}
      />
    </div>
  )
}
