'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Users, 
  Search, 
  Check, 
  X, 
  Clock,
  Mail,
  Filter,
  UserPlus,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ListaEspera } from '@/types/database'
import { formatDateTime, getStatusColor } from '@/lib/utils'

export default function ListaEsperaAdminPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [waitlist, setWaitlist] = useState<ListaEspera[]>([])
  const [filteredWaitlist, setFilteredWaitlist] = useState<ListaEspera[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadWaitlist()
    }
  }, [user])

  useEffect(() => {
    filterWaitlist()
  }, [waitlist, searchTerm, statusFilter])

  const loadWaitlist = async () => {
    try {
      setLoadingData(true)
      const { data, error } = await supabase
        .from('lista_espera')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setWaitlist(data || [])
    } catch (error) {
      console.error('Erro ao carregar lista de espera:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const filterWaitlist = () => {
    let filtered = waitlist

    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.matricula.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.curso?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (statusFilter) {
      filtered = filtered.filter(item => item.status === statusFilter)
    }

    setFilteredWaitlist(filtered)
  }

  const handleStatusChange = async (id: string, newStatus: 'aprovado' | 'rejeitado') => {
    setProcessing(id)

    try {
      const item = waitlist.find(w => w.id === id)
      if (!item) return

      // Atualizar status na lista de espera
      const { error: updateError } = await supabase
        .from('lista_espera')
        .update({ status: newStatus })
        .eq('id', id)

      if (updateError) throw updateError

      // Se aprovado, criar o aluno no sistema
      if (newStatus === 'aprovado') {
        // Verificar se o aluno já existe
        const { data: existingAluno } = await supabase
          .from('alunos')
          .select('id')
          .eq('matricula', item.matricula)
          .single()

        if (!existingAluno) {
          const { error: alunoError } = await supabase
            .from('alunos')
            .insert([{
              matricula: item.matricula,
              nome: item.nome,
              curso: item.curso
            }])

          if (alunoError) {
            console.error('Erro ao criar aluno:', alunoError)
            // Continuar mesmo se der erro ao criar aluno
          }
        }
      }

      // Atualizar lista local
      setWaitlist(prev => 
        prev.map(w => w.id === id ? { ...w, status: newStatus } : w)
      )

      alert(`Solicitação ${newStatus === 'aprovado' ? 'aprovada' : 'rejeitada'} com sucesso!`)
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
      alert('Erro ao atualizar status da solicitação')
    } finally {
      setProcessing(null)
    }
  }

  const handleBulkApprove = async () => {
    const pendingItems = filteredWaitlist.filter(item => item.status === 'pendente')
    
    if (pendingItems.length === 0) {
      alert('Nenhuma solicitação pendente encontrada')
      return
    }

    if (!confirm(`Aprovar todas as ${pendingItems.length} solicitações pendentes?`)) {
      return
    }

    setProcessing('bulk')

    try {
      for (const item of pendingItems) {
        await handleStatusChange(item.id, 'aprovado')
      }
    } catch (error) {
      console.error('Erro na aprovação em lote:', error)
    } finally {
      setProcessing(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta solicitação?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('lista_espera')
        .delete()
        .eq('id', id)

      if (error) throw error

      setWaitlist(prev => prev.filter(w => w.id !== id))
      alert('Solicitação excluída com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir solicitação:', error)
      alert('Erro ao excluir solicitação')
    }
  }

  if (loading || loadingData) {
    return (
      <AdminLayout currentPage="lista-espera">
        <div className="flex items-center justify-center h-64">
          <div className="loading-spinner"></div>
        </div>
      </AdminLayout>
    )
  }

  if (!user || user.tipo !== 'admin') {
    return null
  }

  const stats = {
    total: waitlist.length,
    pendente: waitlist.filter(w => w.status === 'pendente').length,
    aprovado: waitlist.filter(w => w.status === 'aprovado').length,
    rejeitado: waitlist.filter(w => w.status === 'rejeitado').length
  }

  return (
    <AdminLayout currentPage="lista-espera">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Lista de Espera</h2>
            <p className="text-gray-600">Gerencie solicitações de cadastro de estudantes</p>
          </div>
          <Button 
            onClick={handleBulkApprove}
            disabled={processing === 'bulk' || stats.pendente === 0}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Aprovar Todas Pendentes
          </Button>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              <p className="text-sm text-gray-600">Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-yellow-600">{stats.pendente}</p>
              <p className="text-sm text-gray-600">Pendentes</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{stats.aprovado}</p>
              <p className="text-sm text-gray-600">Aprovados</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{stats.rejeitado}</p>
              <p className="text-sm text-gray-600">Rejeitados</p>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por nome, matrícula, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Todos os status</option>
                <option value="pendente">Pendente</option>
                <option value="aprovado">Aprovado</option>
                <option value="rejeitado">Rejeitado</option>
              </select>

              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('')
                }}
              >
                <Filter className="h-4 w-4 mr-2" />
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Lista */}
        <div className="space-y-4">
          {filteredWaitlist.length > 0 ? (
            filteredWaitlist.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {item.nome}
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.status === 'pendente' ? 'bg-yellow-100 text-yellow-800' :
                          item.status === 'aprovado' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                        <div>
                          <p><strong>Matrícula:</strong> {item.matricula}</p>
                          <p><strong>Email:</strong> {item.email || 'Não informado'}</p>
                        </div>
                        <div>
                          <p><strong>Curso:</strong> {item.curso || 'Não informado'}</p>
                          <p><strong>Data:</strong> {formatDateTime(item.created_at)}</p>
                        </div>
                      </div>

                      {item.atividade_solicitada && (
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm">
                            <strong>Atividade de interesse:</strong> {item.atividade_solicitada}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Ações */}
                    {item.status === 'pendente' && (
                      <div className="flex gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(item.id, 'aprovado')}
                          disabled={processing === item.id}
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        >
                          {processing === item.id ? (
                            <div className="loading-spinner w-4 h-4 border-2"></div>
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(item.id, 'rejeitado')}
                          disabled={processing === item.id}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    {item.status !== 'pendente' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(item.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 text-lg">
                  {waitlist.length === 0 
                    ? 'Nenhuma solicitação na lista de espera'
                    : 'Nenhuma solicitação encontrada com os filtros aplicados'
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Instruções */}
        <Card>
          <CardHeader>
            <CardTitle>Instruções de Gerenciamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-ti-success mb-2 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Aprovar Solicitação
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• O aluno será automaticamente cadastrado no sistema</li>
                  <li>• Ele poderá consultar atividades pela matrícula</li>
                  <li>• Status será alterado para "Aprovado"</li>
                  <li>• Use "Aprovar Todas" para aprovar em lote</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-red-600 mb-2 flex items-center">
                  <X className="h-4 w-4 mr-2" />
                  Rejeitar Solicitação
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• A solicitação será marcada como rejeitada</li>
                  <li>• O aluno não será cadastrado no sistema</li>
                  <li>• Solicitações rejeitadas podem ser excluídas</li>
                  <li>• Use com moderação - considere aprovar quando possível</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
