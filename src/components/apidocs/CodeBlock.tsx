import { Fragment, useState } from 'react'
import { Copy, Check } from 'lucide-react'

interface CodeBlockProps {
  code: string
}

const MARKER_REGEX = /§A§([\s\S]*?)§\/A§|\[\[([\s\S]*?)\]\]/g

function highlightPlain(text: string, keyPrefix: string) {
  // Colore strings entre aspas e comentários de linha (// ...)
  const parts = text.split(/("(?:[^"\\]|\\.)*"|\/\/[^\n]*)/g)
  return parts.map((part, i) => {
    if (!part) return null
    if (part.startsWith('"')) {
      return (
        <span key={`${keyPrefix}-s-${i}`} className="text-[#E8B4B4]">
          {part}
        </span>
      )
    }
    if (part.startsWith('//')) {
      return (
        <span key={`${keyPrefix}-c-${i}`} className="text-[#8A7070]">
          {part}
        </span>
      )
    }
    return <Fragment key={`${keyPrefix}-p-${i}`}>{part}</Fragment>
  })
}

export function CodeBlock({ code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  const segments: { type: 'plain' | 'auto' | 'manual'; text: string }[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  MARKER_REGEX.lastIndex = 0
  while ((match = MARKER_REGEX.exec(code))) {
    if (match.index > lastIndex) segments.push({ type: 'plain', text: code.slice(lastIndex, match.index) })
    if (match[1] !== undefined) segments.push({ type: 'auto', text: match[1] })
    else segments.push({ type: 'manual', text: match[2] })
    lastIndex = MARKER_REGEX.lastIndex
  }
  if (lastIndex < code.length) segments.push({ type: 'plain', text: code.slice(lastIndex) })

  const plainCode = segments.map(s => s.text).join('')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(plainCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard indisponível — ignora silenciosamente
    }
  }

  return (
    <div className="relative rounded-[8px] overflow-hidden bg-[#1A1218] dark:bg-[#0D0A0B] border border-[var(--border-card)]">
      <button
        onClick={handleCopy}
        className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-xs font-medium bg-white/10 text-white hover:bg-white/20 transition-colors"
      >
        {copied ? (
          <>
            <Check size={12} /> Copiado ✓
          </>
        ) : (
          <>
            <Copy size={12} /> Copiar
          </>
        )}
      </button>
      <pre className="overflow-x-auto p-4 pr-24 text-[13px] leading-relaxed font-mono">
        <code className="text-[#F5EAE8]" style={{ fontFamily: "'Fira Code','Cascadia Code',monospace" }}>
          {segments.map((seg, i) => {
            if (seg.type === 'auto') {
              return (
                <span key={i} className="text-[var(--primary)] font-semibold">
                  {seg.text}
                </span>
              )
            }
            if (seg.type === 'manual') {
              return (
                <span
                  key={i}
                  title="Substitua pelo valor real"
                  className="text-amber-400 border-b border-dotted border-amber-400 cursor-help"
                >
                  {seg.text}
                </span>
              )
            }
            return <Fragment key={i}>{highlightPlain(seg.text, `${i}`)}</Fragment>
          })}
        </code>
      </pre>
    </div>
  )
}
