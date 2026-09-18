import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Kanban,
  Users,
  Calendar,
  Settings,
  Code,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useClinic } from '../../contexts/ClinicContext'
import { Avatar } from '../ui/Avatar'

const navItems = [
  { label: 'Dashboard',      icon: LayoutDashboard, to: '/dashboard' },
  { label: 'CRM',            icon: Kanban,           to: '/crm' },
  { label: 'Leads / Clientes', icon: Users,          to: '/leads-clientes' },
  { label: 'Agenda',         icon: Calendar,         to: '/agenda' },
]

const adminItems = [
  { label: 'Configurações',  icon: Settings,         to: '/configuracoes' },
]

const bottomItems = [
  { label: 'Doc. API',       icon: Code,             to: '/documentacao-api' },
]

interface NavItemProps {
  icon: React.ElementType
  label: string
  to: string
}

function SidebarNavLink({ icon: Icon, label, to }: NavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        clsx(
          'flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-sm font-medium transition-all duration-150',
          isActive
            ? 'bg-[var(--sidebar-active)] text-[var(--primary)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--sidebar-active)] hover:text-[var(--text-main)]'
        )
      }
    >
      <Icon size={18} strokeWidth={1.5} />
      <span>{label}</span>
    </NavLink>
  )
}

export function Sidebar() {
  const { user, role, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { clinic } = useClinic()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <aside className="w-[240px] min-h-screen bg-[var(--bg-sidebar)] border-r border-[var(--border-card)] flex flex-col">
      {/* Logo / Nome da Clínica */}
      <div className="px-4 py-5 border-b border-[var(--border-card)]">
        {clinic?.logo_url ? (
          <img src={clinic.logo_url} alt="Logo" className="h-8 object-contain" />
        ) : (
          <h1 className="font-heading text-xl text-[var(--primary)] leading-tight">
            {clinic?.nome ?? 'Clínica'}
          </h1>
        )}
      </div>

      {/* Navegação principal */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {navItems.map(item => (
          <SidebarNavLink key={item.to} {...item} />
        ))}

        {role === 'admin' && (
          <>
            <div className="my-2 border-t border-[var(--border-card)]" />
            {adminItems.map(item => (
              <SidebarNavLink key={item.to} {...item} />
            ))}
          </>
        )}

        <div className="flex-1" />

        <div className="my-2 border-t border-[var(--border-card)]" />

        {bottomItems.map(item => (
          <SidebarNavLink key={item.to} {...item} />
        ))}
      </nav>

      {/* Rodapé */}
      <div className="px-3 py-4 border-t border-[var(--border-card)] flex flex-col gap-2">
        {/* Usuário */}
        <div className="flex items-center gap-2 px-2">
          <Avatar name={user?.email} size="sm" />
          <span className="text-xs text-[var(--text-muted)] truncate flex-1">{user?.email}</span>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-1">
          {/* Toggle tema */}
          <button
            onClick={toggleTheme}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[8px] text-xs text-[var(--text-muted)] hover:bg-[var(--sidebar-active)] hover:text-[var(--text-main)] transition-colors"
            title={theme === 'light' ? 'Modo escuro' : 'Modo claro'}
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            {theme === 'light' ? 'Escuro' : 'Claro'}
          </button>

          {/* Logout */}
          <button
            onClick={handleSignOut}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[8px] text-xs text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 transition-colors"
            title="Sair"
          >
            <LogOut size={14} />
            Sair
          </button>
        </div>
      </div>
    </aside>
  )
}
