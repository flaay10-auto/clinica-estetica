import { useState } from 'react'
import { Copy, Check, AlertTriangle } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'

interface NovoTokenModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

async function gerarToken(): Promise<{ raw: string; hash: string }> {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  const raw = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hash = Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')

  return { raw, hash }
}

export function NovoTokenModal({ open, onClose, onCreated }: NovoTokenModalProps) {
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [rawToken, setRawToken] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const toast = useToast()

  function reset() {
    setLabel('')
    setError(null)
    setRawToken(null)
    setCopied(false)
  }

  function handleClose() {
    const hadToken = rawToken !== null
    reset()
    onClose()
    if (hadToken) onCreated()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!label.trim()) {
      setError('Informe um nome para identificar este token (ex.: "N8N produção").')
      return
    }

    setSaving(true)
    const { raw, hash } = await gerarToken()

    const { error: insertError } = await supabase.from('api_tokens').insert({
      label: label.trim(),
      token_hash: hash,
      ativo: true,
    })

    setSaving(false)
    if (insertError) {
      toast.error('Não foi possível criar o token.')
      return
    }
    setRawToken(raw)
  }

  async function handleCopy() {
    if (!rawToken) return
    try {
      await navigator.clipboard.writeText(rawToken)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignora
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title={rawToken ? 'Token criado' : 'Novo token de API'}>
      {rawToken ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2 bg-[var(--warn-soft,#fbf1de)] border border-yellow-200 dark:border-yellow-900 rounded-[8px] px-3 py-2.5">
            <AlertTriangle size={16} className="text-yellow-600 dark:text-yellow-500 shrink-0 mt-0.5" />
            <p className="text-xs text-[var(--text-main)]">
              Esse valor só aparece <b>uma vez</b>. Copie agora e guarde num cofre de senhas ou
              direto na variável de ambiente do n8n/Chatwoot — ele não pode ser recuperado depois.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-[var(--bg-base)] border border-[var(--border-card)] rounded-[8px] px-3 py-2.5 break-all">
              {rawToken}
            </code>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={copied ? <Check size={14} /> : <Copy size={14} />}
              onClick={handleCopy}
            >
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleClose}>Já copiei, fechar</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Nome do token"
            placeholder="Ex.: N8N & Chatwoot API"
            value={label}
            onChange={e => setLabel(e.target.value)}
            error={error ?? undefined}
            disabled={saving}
          />
          <p className="text-xs text-[var(--text-muted)]">
            Um valor aleatório de 256 bits será gerado agora. Só o hash dele fica salvo no banco —
            o valor original será mostrado uma única vez, na próxima tela.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={handleClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Gerar token
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
