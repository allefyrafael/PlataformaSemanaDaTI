'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Calendar, 
  Users, 
  CheckCircle, 
  Clock, 
  UserCheck,
  FileText,
  QrCode,
  TrendingUp
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatDate, getDayLabel, getTurnoLabel } from '@/lib/utils'

interface DashboardStats {
  totalAtividades: number
  totalAlunos: number
  totalPresencas: number
  totalVoluntarios: number
  atividadesHoje: number
  presencasHoje: number
}

export default function AdminDashboard() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalAtividades: 0,
    totalAlunos: 0,
    totalPresencas: 0,
    totalVoluntarios: 0,
    atividadesHoje: 0,
    presencasHoje: 0
  })
  const [recentActivities, setRecentActivities] = useState<any[]>([])
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    try {
      setLoadingStats(true)

      // Buscar estatísticas
      const [
        atividadesResult,
        alunosResult,
        presencasResult,
        voluntariosResult,
        recentPresencasResult
      ] = await Promise.all([
        supabase.from('atividades').select('id', { count: 'exact' }),
        supabase.from('alunos').select('id', { count: 'exact' }),
        supabase.from('presencas').select('id', { count: 'exact' }),
        supabase.from('usuarios').select('id', { count: 'exact' }).eq('tipo', 'voluntario'),
        supabase
          .from('presencas')
          .select(`
            id,
            created_at,
            alunos(nome, matricula),
            atividades(nome, sala)
          `)
          .order('created_at', { ascending: false })
          .limit(5)
      ])

      // Buscar presenças de hoje
      const today = new Date().toISOString().split('T')[0]
      const presencasHojeResult = await supabase
        .from('presencas')
        .select('id', { count: 'exact' })
        .gte('created_at', `${today}T00:00:00`)
        .lt('created_at', `${today}T23:59:59`)

      setStats({
        totalAtividades: atividadesResult.count || 0,
        totalAlunos: alunosResult.count || 0,
        totalPresencas: presencasResult.count || 0,
        totalVoluntarios: voluntariosResult.count || 0,
        atividadesHoje: 0, // Calculado baseado no dia atual
        presencasHoje: presencasHojeResult.count || 0
      })

      setRecentActivities(recentPresencasResult.data || [])
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error)
    } finally {
      setLoadingStats(false)
    }
  }

  if (loading || loadingStats) {
    return (
      <AdminLayout currentPage="dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="loading-spinner"></div>
        </div>
      </AdminLayout>
    )
  }

  if (!user || user.tipo !== 'admin') {
    return null
  }

  const statCards = [
    {
      title: "Total de Atividades",
      value: stats.totalAtividades,
      icon: Calendar,
      color: "text-ti-blue",
      bgColor: "bg-blue-50"
    },
    {
      title: "Alunos Cadastrados",
      value: stats.totalAlunos,
      icon: Users,
      color: "text-ti-orange",
      bgColor: "bg-orange-50"
    },
    {
      title: "Presenças Registradas",
      value: stats.totalPresencas,
      icon: CheckCircle,
      color: "text-ti-success",
      bgColor: "bg-green-50"
    },
    {
      title: "Voluntários Ativos",
      value: stats.totalVoluntarios,
      icon: UserCheck,
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    }
  ]

  return (
    <AdminLayout currentPage="dashboard">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600">Visão geral do sistema de controle de presença</p>
        </div>

        {/* Cards de estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {statCards.map((card, index) => {
            const Icon = card.icon
            return (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">
                        {card.title}
                      </p>
                      <p className="text-3xl font-bold text-gray-900">
                        {card.value}
                      </p>
                    </div>
                    <div className={`p-3 rounded-full ${card.bgColor}`}>
                      <Icon className={`h-6 w-6 ${card.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Métricas de hoje */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="h-5 w-5 mr-2 text-ti-orange" />
                Atividade de Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Presenças registradas hoje:</span>
                  <span className="font-bold text-ti-success">{stats.presencasHoje}</span>
                </div>
                <div className="flex justify-between">
                  <span>Data:</span>
                  <span>{formatDate(new Date())}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-ti-blue" />
                Ações Rápidas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => router.push('/admin/scanner')}
              >
                <QrCode className="h-4 w-4 mr-2" />
                Abrir Scanner
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => router.push('/admin/atividades')}
              >
                <Calendar className="h-4 w-4 mr-2" />
                Gerenciar Atividades
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => router.push('/admin/usuarios')}
              >
                <Users className="h-4 w-4 mr-2" />
                Gerenciar Usuários
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => router.push('/admin/atribuicoes')}
              >
                <UserCheck className="h-4 w-4 mr-2" />
                Atribuições
              </Button>
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => router.push('/admin/relatorios')}
              >
                <FileText className="h-4 w-4 mr-2" />
                Ver Relatórios
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Atividades recentes */}
        <Card>
          <CardHeader>
            <CardTitle>Presenças Recentes</CardTitle>
            <CardDescription>
              Últimas 5 presenças registradas no sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length > 0 ? (
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div 
                    key={activity.id} 
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-ti-success rounded-full"></div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {activity.alunos?.nome}
                        </p>
                        <p className="text-sm text-gray-600">
                          {activity.alunos?.matricula} • {activity.atividades?.nome}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {new Date(activity.created_at).toLocaleString('pt-BR')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {activity.atividades?.sala}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>Nenhuma presença registrada ainda</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
