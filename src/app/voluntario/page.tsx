'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Calendar, 
  Clock, 
  MapPin,
  UserCheck,
  QrCode,
  Users,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase'

interface Atividade {
  id: string
  nome: string
  sala: string
  horario_inicio: string
  horario_fim: string
  dia: number
  turno: string
}

interface Atribuicao {
  id: string
  atividade: Atividade
}

interface Presenca {
  id: string
  aluno_id: string
  atividade_id: string
  data_presenca: string
  aluno: {
    nome: string
    matricula: string
  }
  atividade: {
    nome: string
    sala: string
  }
}

export default function VoluntarioPage() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const [atribuicoes, setAtribuicoes] = useState<Atribuicao[]>([])
  const [presencas, setPresencas] = useState<Presenca[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [selectedAtividade, setSelectedAtividade] = useState<string>('')

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'voluntario')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'voluntario') {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    try {
      setLoadingData(true)
      
      console.log('🔍 Carregando dados do voluntário:', user?.id)
      
      // Primeiro, verificar se existem dados na tabela voluntario_atividades
      const { data: allAtribuicoes, error: allAtribuicoesError } = await supabaseAdmin
        .from('voluntario_atividades')
        .select('*')
        .limit(10)

      console.log('📊 Total de registros em voluntario_atividades:', allAtribuicoes?.length || 0)
      if (allAtribuicoesError) {
        console.error('❌ Erro ao verificar voluntario_atividades:', allAtribuicoesError)
      }

      // Buscar atribuições do voluntário específico
      const { data: atribuicoesData, error: atribuicoesError } = await supabaseAdmin
        .from('voluntario_atividades')
        .select(`
          id,
          voluntario_id,
          atividade_id
        `)
        .eq('voluntario_id', user?.id)

      if (atribuicoesError) {
        console.error('❌ Erro ao buscar atribuições:', atribuicoesError)
        throw atribuicoesError
      }

      console.log('✅ Atribuições encontradas:', atribuicoesData?.length || 0)
      console.log('📋 IDs das atribuições:', atribuicoesData?.map(a => a.atividade_id))

      // Se não há atribuições, mostrar mensagem
      if (!atribuicoesData || atribuicoesData.length === 0) {
        console.log('⚠️ Nenhuma atribuição encontrada para este voluntário')
        setAtribuicoes([])
        setPresencas([])
        return
      }

      // Buscar dados das atividades separadamente
      const atividadeIds = atribuicoesData.map(a => a.atividade_id)
      const { data: atividadesData, error: atividadesError } = await supabaseAdmin
        .from('atividades')
        .select('id, nome, sala, horario_inicio, horario_fim, dia, turno')
        .in('id', atividadeIds)

      if (atividadesError) {
        console.error('❌ Erro ao buscar atividades:', atividadesError)
        throw atividadesError
      }

      console.log('✅ Atividades encontradas:', atividadesData?.length || 0)

      // Combinar dados
      const atribuicoesCompletas = atribuicoesData.map(atribuicao => ({
        id: atribuicao.id,
        atividade: atividadesData?.find(a => a.id === atribuicao.atividade_id) || null
      })).filter(a => a.atividade !== null)

      console.log('✅ Atribuições completas:', atribuicoesCompletas.length)

      // Buscar presenças
      const { data: presencasData, error: presencasError } = await supabaseAdmin
        .from('presencas')
        .select(`
          id,
          aluno_id,
          atividade_id,
          data_presenca,
          voluntario_id,
          aluno:alunos(nome, matricula),
          atividade:atividades(nome, sala)
        `)
        .eq('voluntario_id', user?.id)
        .order('data_presenca', { ascending: false })

      if (presencasError) {
        console.error('❌ Erro ao buscar presenças:', presencasError)
        // Não falhar se presenças derem erro
      }

      setAtribuicoes(atribuicoesCompletas)
      setPresencas(presencasData || [])
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const getTurnoLabel = (turno: string) => {
    return turno === 'matutino' ? 'Matutino' : 'Noturno'
  }

  const getDiaLabel = (dia: number) => {
    return dia === 1 ? 'Dia 22' : 'Dia 23'
  }

  const getAtividadesByDiaTurno = (dia: number, turno: string) => {
    return atribuicoes.filter(a => a.atividade.dia === dia && a.atividade.turno === turno)
  }

  const getPresencasByAtividade = (atividadeId: string) => {
    return presencas.filter(p => p.atividade_id === atividadeId)
  }

  const formatTime = (time: string) => {
    return time.substring(0, 5) // Remove segundos
  }

  if (loading || loadingData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (!user || user.tipo !== 'voluntario') {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-ti-gradient rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">TI</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Semana da TI - Voluntário
                </h1>
                <p className="text-gray-600">Bem-vindo, {user.nome}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => router.push('/presenca')}
                className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Registrar Presença
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  logout()
                  router.push('/')
                }}
              >
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* Resumo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Calendar className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Atividades Atribuídas</p>
                    <p className="text-2xl font-bold text-gray-900">{atribuicoes.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Presenças Registradas</p>
                    <p className="text-2xl font-bold text-gray-900">{presencas.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-3 bg-orange-100 rounded-full">
                    <Users className="h-6 w-6 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Status</p>
                    <p className="text-lg font-bold text-gray-900">Ativo</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Atividades por dia e turno */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">Suas Atividades</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Dia 22 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">Dia 22 (22/09)</h3>
                
                {/* Matutino */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base">
                      <Clock className="h-4 w-4 mr-2 text-ti-orange" />
                      Matutino
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {getAtividadesByDiaTurno(1, 'matutino').map((atribuicao) => (
                        <div key={atribuicao.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{atribuicao.atividade.nome}</h4>
                              <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {atribuicao.atividade.sala}
                                </span>
                                <span className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatTime(atribuicao.atividade.horario_inicio)} - {formatTime(atribuicao.atividade.horario_fim)}
                                </span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setSelectedAtividade(atribuicao.atividade.id)}
                              className="bg-ti-orange hover:bg-ti-orange/90"
                            >
                              <QrCode className="h-4 w-4 mr-1" />
                              Scanner
                            </Button>
                          </div>
                        </div>
                      ))}
                      {getAtividadesByDiaTurno(1, 'matutino').length === 0 && (
                        <p className="text-gray-500 text-sm italic">Nenhuma atividade atribuída</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Noturno */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base">
                      <Clock className="h-4 w-4 mr-2 text-ti-orange" />
                      Noturno
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {getAtividadesByDiaTurno(1, 'noturno').map((atribuicao) => (
                        <div key={atribuicao.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{atribuicao.atividade.nome}</h4>
                              <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {atribuicao.atividade.sala}
                                </span>
                                <span className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatTime(atribuicao.atividade.horario_inicio)} - {formatTime(atribuicao.atividade.horario_fim)}
                                </span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setSelectedAtividade(atribuicao.atividade.id)}
                              className="bg-ti-orange hover:bg-ti-orange/90"
                            >
                              <QrCode className="h-4 w-4 mr-1" />
                              Scanner
                            </Button>
                          </div>
                        </div>
                      ))}
                      {getAtividadesByDiaTurno(1, 'noturno').length === 0 && (
                        <p className="text-gray-500 text-sm italic">Nenhuma atividade atribuída</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Dia 23 */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">Dia 23 (23/09)</h3>
                
                {/* Matutino */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base">
                      <Clock className="h-4 w-4 mr-2 text-ti-orange" />
                      Matutino
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {getAtividadesByDiaTurno(2, 'matutino').map((atribuicao) => (
                        <div key={atribuicao.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{atribuicao.atividade.nome}</h4>
                              <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {atribuicao.atividade.sala}
                                </span>
                                <span className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatTime(atribuicao.atividade.horario_inicio)} - {formatTime(atribuicao.atividade.horario_fim)}
                                </span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setSelectedAtividade(atribuicao.atividade.id)}
                              className="bg-ti-orange hover:bg-ti-orange/90"
                            >
                              <QrCode className="h-4 w-4 mr-1" />
                              Scanner
                            </Button>
                          </div>
                        </div>
                      ))}
                      {getAtividadesByDiaTurno(2, 'matutino').length === 0 && (
                        <p className="text-gray-500 text-sm italic">Nenhuma atividade atribuída</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Noturno */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base">
                      <Clock className="h-4 w-4 mr-2 text-ti-orange" />
                      Noturno
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {getAtividadesByDiaTurno(2, 'noturno').map((atribuicao) => (
                        <div key={atribuicao.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{atribuicao.atividade.nome}</h4>
                              <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {atribuicao.atividade.sala}
                                </span>
                                <span className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatTime(atribuicao.atividade.horario_inicio)} - {formatTime(atribuicao.atividade.horario_fim)}
                                </span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setSelectedAtividade(atribuicao.atividade.id)}
                              className="bg-ti-orange hover:bg-ti-orange/90"
                            >
                              <QrCode className="h-4 w-4 mr-1" />
                              Scanner
                            </Button>
                          </div>
                        </div>
                      ))}
                      {getAtividadesByDiaTurno(2, 'noturno').length === 0 && (
                        <p className="text-gray-500 text-sm italic">Nenhuma atividade atribuída</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* Presenças recentes */}
          <Card>
            <CardHeader>
              <CardTitle>Presenças Registradas</CardTitle>
              <CardDescription>
                Últimas presenças registradas por você
              </CardDescription>
            </CardHeader>
            <CardContent>
              {presencas.length > 0 ? (
                <div className="space-y-3">
                  {presencas.slice(0, 10).map((presenca) => (
                    <div key={presenca.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <div>
                          <p className="font-medium text-gray-900">{presenca.aluno.nome}</p>
                          <p className="text-sm text-gray-600">
                            {presenca.aluno.matricula} • {presenca.atividade.nome}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">
                          {new Date(presenca.data_presenca).toLocaleString('pt-BR')}
                        </p>
                        <p className="text-xs text-gray-500">{presenca.atividade.sala}</p>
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
      </div>
    </div>
  )
}