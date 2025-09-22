'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  FileText, 
  QrCode, 
  ClipboardList,
  LogOut,
  Menu,
  X,
  Upload,
  Download,
  UserCheck,
  CheckCircle
} from 'lucide-react'
import Link from 'next/link'

interface AdminLayoutProps {
  children: React.ReactNode
  currentPage?: string
}

export default function AdminLayout({ children, currentPage }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  const menuItems = [
    {
      href: '/admin',
      icon: LayoutDashboard,
      label: 'Dashboard',
      id: 'dashboard'
    },
    {
      href: '/admin/atividades',
      icon: Calendar,
      label: 'Atividades',
      id: 'atividades'
    },
    {
      href: '/admin/usuarios',
      icon: Users,
      label: 'Usuários',
      id: 'usuarios'
    },
    {
      href: '/admin/atribuicoes',
      icon: UserCheck,
      label: 'Atribuições',
      id: 'atribuicoes'
    },
    {
      href: '/admin/csv',
      icon: Upload,
      label: 'Import/Export CSV',
      id: 'csv'
    },
    {
      href: '/presenca',
      icon: CheckCircle,
      label: 'Registro de Presença',
      id: 'presenca'
    },
    {
      href: '/admin/scanner',
      icon: QrCode,
      label: 'Scanner',
      id: 'scanner'
    },
    {
      href: '/admin/lista-espera',
      icon: ClipboardList,
      label: 'Lista de Espera',
      id: 'lista-espera'
    },
    {
      href: '/admin/relatorios',
      icon: FileText,
      label: 'Relatórios',
      id: 'relatorios'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden mr-2"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-ti-gradient rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">TI</span>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Semana da TI - Admin
                </h1>
                <p className="text-sm text-gray-500">Controle de Presença</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{user?.nome}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.tipo}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Sair"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <nav className="h-full overflow-y-auto pt-16 lg:pt-4">
            <div className="px-3 pb-4">
              <ul className="space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon
                  const isActive = currentPage === item.id
                  
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className={`
                          flex items-center px-3 py-2 rounded-lg transition-colors duration-200
                          ${isActive 
                            ? 'bg-ti-gradient text-white' 
                            : 'text-gray-700 hover:bg-gray-100'
                          }
                        `}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <Icon className="h-5 w-5 mr-3" />
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>
        </aside>

        {/* Overlay para mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 lg:ml-0">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
