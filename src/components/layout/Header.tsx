import { useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { Avatar } from '../ui/Avatar'

const pageTitles: Record<string, string> = {
  '/dashboard':       'Dashboard',
  '/crm':             'CRM',
  '/leads-clientes':  'Leads & Clientes',
  '/agenda':          'Agenda',
  '/configuracoes':   'Configurações',
  '/documentacao-api': 'Documentação da API',
}

export function Header() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const title = pageTitles[pathname] ?? 'Sistema'

  return (
    <header className="h-16 bg-[var(--bg-card)] border-b border-[var(--border-card)] flex items-center justify-between px-6">
      <h2 className="font-heading text-2xl text-[var(--text-main)]">{title}</h2>
      <div className="flex items-center gap-3">
        <span className="text-sm text-[var(--text-muted)] hidden sm:block">{user?.email}</span>
        <Avatar name={user?.email} size="sm" />
      </div>
    </header>
  )
}
