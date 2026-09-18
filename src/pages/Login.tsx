import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!email.trim() || !password.trim()) {
      setError('Preencha o e-mail e a senha.')
      return
    }

    setLoading(true)
    const { error: authError } = await signIn(email.trim(), password)
    setLoading(false)

    if (authError) {
      setError('E-mail ou senha incorretos.')
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-base)]">
      {/* Painel esquerdo — decorativo */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-[var(--bg-sidebar)] border-r border-[var(--border-card)] p-12">
        <div className="flex items-center gap-2 text-[var(--primary)]">
          <Sparkles size={20} strokeWidth={1.5} />
          <span className="font-heading text-xl">Clínica de Estética</span>
        </div>

        <div>
          <h1 className="font-heading text-5xl leading-tight text-[var(--text-main)] mb-4">
            Bem-vinda ao<br />seu sistema.
          </h1>
          <p className="text-[var(--text-muted)] text-base leading-relaxed max-w-xs">
            Gerencie sua agenda, seus leads e seus clientes com elegância e eficiência.
          </p>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} Clínica de Estética
        </p>
      </div>

      {/* Painel direito — formulário */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Header mobile */}
          <div className="flex items-center gap-2 text-[var(--primary)] mb-8 lg:hidden">
            <Sparkles size={18} strokeWidth={1.5} />
            <span className="font-heading text-lg">Clínica de Estética</span>
          </div>

          <h2 className="font-heading text-3xl text-[var(--text-main)] mb-1">Entrar</h2>
          <p className="text-sm text-[var(--text-muted)] mb-8">
            Acesse sua conta para continuar.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <Input
              label="E-mail"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              disabled={loading}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-main)]">Senha</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={loading}
                  className="w-full rounded-[8px] border border-[var(--border-card)] px-3 py-2 pr-10 text-sm bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent hover:border-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm px-4 py-3 rounded-[8px]">
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              {loading ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
