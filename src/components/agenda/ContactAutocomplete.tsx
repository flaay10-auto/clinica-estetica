import { useEffect, useRef, useState } from 'react'
import { Search, User } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export interface ContactSelection {
  type: 'lead' | 'cliente'
  id: string
  nome: string
  whatsapp: string
}

interface ContactAutocompleteProps {
  value: ContactSelection | null
  onChange: (contact: ContactSelection | null) => void
}

export function ContactAutocomplete({ value, onChange }: ContactAutocompleteProps) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<ContactSelection[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  useEffect(() => {
    if (!term.trim() || term.length < 2) {
      setResults([])
      return
    }
    setLoading(true)
    const handle = setTimeout(async () => {
      const like = `%${term.trim()}%`
      const [{ data: leads }, { data: clientes }] = await Promise.all([
        supabase
          .from('leads_estetica')
          .select('id, nome_lead, whatsapp_lead')
          .or(`nome_lead.ilike.${like},whatsapp_lead.ilike.${like}`)
          .limit(6),
        supabase
          .from('clientes_estetica')
          .select('id, lead:leads_estetica(nome_lead, whatsapp_lead)')
          .limit(20),
      ])

      const leadResults: ContactSelection[] = (leads ?? []).map((l: any) => ({
        type: 'lead',
        id: l.id,
        nome: l.nome_lead ?? 'Sem nome',
        whatsapp: l.whatsapp_lead,
      }))

      const clienteResults: ContactSelection[] = (clientes ?? [])
        .filter((c: any) => {
          const nome = (c.lead?.nome_lead ?? '').toLowerCase()
          const whats = (c.lead?.whatsapp_lead ?? '').toLowerCase()
          const t = term.trim().toLowerCase()
          return nome.includes(t) || whats.includes(t)
        })
        .slice(0, 6)
        .map((c: any) => ({
          type: 'cliente' as const,
          id: c.id,
          nome: c.lead?.nome_lead ?? 'Sem nome',
          whatsapp: c.lead?.whatsapp_lead ?? '',
        }))

      setResults([...clienteResults, ...leadResults])
      setLoading(false)
      setOpen(true)
    }, 300)

    return () => clearTimeout(handle)
  }, [term])

  return (
    <div className="flex flex-col gap-1.5 relative" ref={boxRef}>
      <label className="text-sm font-medium text-[var(--text-main)]">Lead ou Cliente</label>
      {value ? (
        <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-card)] px-3 py-2 bg-[var(--bg-card)]">
          <div className="flex items-center gap-2 text-sm text-[var(--text-main)]">
            <User size={14} className="text-[var(--primary)]" />
            {value.nome} · {value.whatsapp}
            <span className="text-xs text-[var(--text-muted)]">({value.type === 'cliente' ? 'cliente' : 'lead'})</span>
          </div>
          <button
            type="button"
            className="text-xs text-[var(--primary)] hover:underline"
            onClick={() => {
              onChange(null)
              setTerm('')
            }}
          >
            trocar
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={term}
            onChange={e => setTerm(e.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder="Buscar por nome ou WhatsApp"
            className="w-full rounded-[8px] border border-[var(--border-card)] pl-8 pr-3 py-2 text-sm bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          {open && (
            <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto rounded-[8px] border border-[var(--border-card)] bg-[var(--bg-card)] shadow-dropdown">
              {loading ? (
                <p className="text-xs text-[var(--text-muted)] px-3 py-2">Buscando…</p>
              ) : results.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] px-3 py-2">Nenhum resultado</p>
              ) : (
                results.map(r => (
                  <button
                    type="button"
                    key={`${r.type}-${r.id}`}
                    onClick={() => {
                      onChange(r)
                      setOpen(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-between"
                  >
                    <span className="text-[var(--text-main)]">{r.nome}</span>
                    <span className="text-xs text-[var(--text-muted)]">{r.whatsapp}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
