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
  Clock, 
  MapPin,
  UserCheck,
  Plus,
  Trash2,
  CheckCircle,
  Search,
  X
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

interface Voluntario {
  id: string
  nome: string
  email: string
  tipo: string
}

interface Atribuicao {
  id: string
  voluntario_id: string
  atividade_id: string
  voluntario: Voluntario
  atividade: Atividade
}

interface AtribuicaoForm {
  voluntario_id: string
  atividade_id: string
}

export default function AtribuicoesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [atribuicoes, setAtribuicoes] = useState<Atribuicao[]>([])
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [voluntarios, setVoluntarios] = useState<Voluntario[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<AtribuicaoForm>({
    voluntario_id: '',
    atividade_id: ''
  })
  const [selectedVoluntario, setSelectedVoluntario] = useState<string>('')
  const [showSlotModal, setShowSlotModal] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<{
    voluntarioId: string
    voluntarioNome: string
    dia: number
    turno: string
  } | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [voluntarioSearchTerm, setVoluntarioSearchTerm] = useState('')

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    try {
      setLoadingData(true)
      
      console.log('🔍 Carregando dados de atribuições...')
      
      const [atribuicoesResult, atividadesResult, voluntariosResult] = await Promise.all([
        supabaseAdmin
          .from('voluntario_atividades')
          .select(`
            id,
            voluntario_id,
            atividade_id,
            voluntario:usuarios!voluntario_id(id, nome, email, tipo),
            atividade:atividades!atividade_id(id, nome, sala, horario_inicio, horario_fim, dia, turno)
          `),
        supabaseAdmin
          .from('atividades')
          .select('*')
          .order('dia, turno, horario_inicio'),
        supabaseAdmin
          .from('usuarios')
          .select('*')
          .eq('tipo', 'voluntario')
          .order('nome')
      ])

      if (atribuicoesResult.error) throw atribuicoesResult.error
      if (atividadesResult.error) throw atividadesResult.error
      if (voluntariosResult.error) throw voluntariosResult.error

      console.log('✅ Dados carregados:')
      console.log('- Atribuições:', atribuicoesResult.data?.length || 0)
      console.log('- Atividades:', atividadesResult.data?.length || 0)
      console.log('- Voluntários:', voluntariosResult.data?.length || 0)
      console.log('Voluntários encontrados:', voluntariosResult.data)

      setAtribuicoes(atribuicoesResult.data || [])
      setAtividades(atividadesResult.data || [])
      setVoluntarios(voluntariosResult.data || [])
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const handleCreateAtribuicao = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data, error } = await supabaseAdmin
        .from('voluntario_atividades')
        .insert([formData])
        .select(`
          id,
          voluntario_id,
          atividade_id,
          voluntario:usuarios!voluntario_id(id, nome, email, tipo),
          atividade:atividades!atividade_id(id, nome, sala, horario_inicio, horario_fim, dia, turno)
        `)
        .single()

      if (error) throw error
      
      setAtribuicoes([data, ...atribuicoes])
      setShowModal(false)
      setFormData({ voluntario_id: '', atividade_id: '' })
      alert('Atribuição criada com sucesso!')
    } catch (error: any) {
      console.error('Erro ao criar atribuição:', error)
      alert(`Erro ao criar atribuição: ${error.message}`)
    }
  }

  const handleDeleteAtribuicao = async (atribuicaoId: string) => {
    if (!confirm('Tem certeza que deseja remover esta atribuição?')) return

    try {
      const { error } = await supabaseAdmin
        .from('voluntario_atividades')
        .delete()
        .eq('id', atribuicaoId)

      if (error) throw error
      
      setAtribuicoes(atribuicoes.filter(a => a.id !== atribuicaoId))
      alert('Atribuição removida com sucesso!')
    } catch (error: any) {
      console.error('Erro ao remover atribuição:', error)
      alert(`Erro ao remover atribuição: ${error.message}`)
    }
  }

  const getAtividadesByVoluntario = (voluntarioId: string) => {
    return atribuicoes.filter(a => a.voluntario_id === voluntarioId)
  }

  const getAtividadesByDiaTurno = (dia: number, turno: string) => {
    return atividades.filter(a => a.dia === dia && a.turno === turno)
  }

  const getTurnoLabel = (turno: string) => {
    return turno === 'matutino' ? 'Matutino' : 'Noturno'
  }

  const getDiaLabel = (dia: number) => {
    return dia === 1 ? 'Dia 22' : 'Dia 23'
  }

  const openSlotModal = (voluntarioId: string, voluntarioNome: string, dia: number, turno: string) => {
    setSelectedSlot({ voluntarioId, voluntarioNome, dia, turno })
    setSearchTerm('')
    setShowSlotModal(true)
  }

  const closeSlotModal = () => {
    setShowSlotModal(false)
    setSelectedSlot(null)
    setSearchTerm('')
  }

  const handleSlotAtribuicao = async (atividadeId: string) => {
    if (!selectedSlot) return

    try {
      const { data, error } = await supabaseAdmin
        .from('voluntario_atividades')
        .insert([{
          voluntario_id: selectedSlot.voluntarioId,
          atividade_id: atividadeId
        }])
        .select(`
          id,
          voluntario_id,
          atividade_id,
          voluntario:usuarios!voluntario_id(id, nome, email, tipo),
          atividade:atividades!atividade_id(id, nome, sala, horario_inicio, horario_fim, dia, turno)
        `)
        .single()

      if (error) throw error
      
      setAtribuicoes([data, ...atribuicoes])
      closeSlotModal()
      alert('Atividade atribuída com sucesso!')
    } catch (error: any) {
      console.error('Erro ao atribuir atividade:', error)
      alert(`Erro ao atribuir atividade: ${error.message}`)
    }
  }

  const getFilteredAtividades = () => {
    if (!selectedSlot) return []
    
    return atividades.filter(atividade => {
      const matchesDiaTurno = atividade.dia === selectedSlot.dia && atividade.turno === selectedSlot.turno
      const matchesSearch = searchTerm === '' || 
        atividade.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        atividade.sala.toLowerCase().includes(searchTerm.toLowerCase())
      
      // Verificar se a atividade já está atribuída ao voluntário
      const jaAtribuida = atribuicoes.some(a => 
        a.voluntario_id === selectedSlot.voluntarioId && 
        a.atividade_id === atividade.id
      )
      
      return matchesDiaTurno && matchesSearch && !jaAtribuida
    })
  }

  const getFilteredVoluntarios = () => {
    return voluntarios.filter(voluntario => {
      const matchesSearch = voluntarioSearchTerm === '' || 
        voluntario.nome.toLowerCase().includes(voluntarioSearchTerm.toLowerCase()) ||
        voluntario.email.toLowerCase().includes(voluntarioSearchTerm.toLowerCase())
      
      return matchesSearch
    })
  }

  if (loading || loadingData) {
    return (
      <AdminLayout currentPage="atribuicoes">
        <div className="flex items-center justify-center h-64">
          <div className="loading-spinner"></div>
        </div>
      </AdminLayout>
    )
  }

  if (!user || user.tipo !== 'admin') {
    return null
  }

  return (
    <AdminLayout currentPage="atribuicoes">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Atribuições de Atividades</h2>
            <p className="text-gray-600">Gerencie as atribuições de voluntários por dia e turno</p>
          </div>
          <Button onClick={() => setShowModal(true)} className="bg-ti-orange hover:bg-ti-orange/90">
            <Plus className="h-4 w-4 mr-2" />
            Nova Atribuição
          </Button>
        </div>

        {/* Campo de busca de voluntários */}
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Buscar Voluntário
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Digite o nome ou email do voluntário..."
                  value={voluntarioSearchTerm}
                  onChange={(e) => setVoluntarioSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                />
              </div>
            </div>
            <div className="text-sm text-gray-500">
              {getFilteredVoluntarios().length} de {voluntarios.length} voluntários
            </div>
          </div>
        </div>

        {/* Resumo por voluntário */}
        <div className="grid gap-6">
          {getFilteredVoluntarios().length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 text-lg">
                  {voluntarioSearchTerm 
                    ? `Nenhum voluntário encontrado para "${voluntarioSearchTerm}"`
                    : 'Nenhum voluntário cadastrado'
                  }
                </p>
                {voluntarioSearchTerm && (
                  <Button
                    variant="outline"
                    onClick={() => setVoluntarioSearchTerm('')}
                    className="mt-4"
                  >
                    Limpar busca
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            getFilteredVoluntarios().map((voluntario) => {
            const atividadesVoluntario = getAtividadesByVoluntario(voluntario.id)
            const atividadesPorDiaTurno = {
              '22-matutino': atividadesVoluntario.filter(a => a.atividade.dia === 1 && a.atividade.turno === 'matutino'),
              '22-noturno': atividadesVoluntario.filter(a => a.atividade.dia === 1 && a.atividade.turno === 'noturno'),
              '23-matutino': atividadesVoluntario.filter(a => a.atividade.dia === 2 && a.atividade.turno === 'matutino'),
              '23-noturno': atividadesVoluntario.filter(a => a.atividade.dia === 2 && a.atividade.turno === 'noturno')
            }

            return (
              <Card key={voluntario.id}>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <UserCheck className="h-5 w-5 mr-2 text-ti-orange" />
                    {voluntario.nome}
                  </CardTitle>
                  <CardDescription>{voluntario.email}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Object.entries(atividadesPorDiaTurno).map(([key, atividades]) => {
                      const [dia, turno] = key.split('-')
                      const diaNum = parseInt(dia) - 21 // Converter 22 para 1, 23 para 2
                      return (
                        <div key={key} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-sm text-gray-700">
                              {getDiaLabel(diaNum)} - {getTurnoLabel(turno)}
                            </h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openSlotModal(voluntario.id, voluntario.nome, diaNum, turno)}
                              className="text-ti-orange hover:text-ti-orange/80 hover:bg-orange-50 p-1"
                              title="Atribuir atividade"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {atividades.length > 0 ? (
                              atividades.map((atribuicao) => (
                                <div key={atribuicao.id} className="flex items-start justify-between bg-gray-50 p-2 rounded">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-gray-900 truncate">
                                      {atribuicao.atividade.nome}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                      {atribuicao.atividade.sala} • {atribuicao.atividade.horario_inicio}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteAtribuicao(atribuicao.id)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 p-1 flex-shrink-0 ml-2"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))
                            ) : (
                              <div className="text-center py-2">
                                <p className="text-xs text-gray-500 italic mb-2">Nenhuma atividade atribuída</p>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openSlotModal(voluntario.id, voluntario.nome, diaNum, turno)}
                                  className="text-xs text-ti-orange border-ti-orange hover:bg-orange-50"
                                >
                                  <Plus className="h-3 w-3 mr-1" />
                                  Atribuir
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })
          )}
        </div>

        {voluntarios.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500 text-lg">Nenhum voluntário encontrado</p>
              <p className="text-gray-400 text-sm">Crie voluntários primeiro em "Gerenciar Usuários"</p>
            </CardContent>
          </Card>
        )}

        {/* Modal de criação global */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md mx-4">
              <CardHeader className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowModal(false)}
                  className="absolute right-2 top-2 p-1 h-8 w-8 text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                  title="Fechar"
                >
                  <X className="h-4 w-4" />
                </Button>
                <CardTitle>Nova Atribuição</CardTitle>
                <CardDescription>
                  Atribua uma atividade a um voluntário
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateAtribuicao} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Voluntário
                    </label>
                    <select
                      value={formData.voluntario_id}
                      onChange={(e) => setFormData({ ...formData, voluntario_id: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                      required
                    >
                      <option value="">Selecione um voluntário</option>
                      {voluntarios.map((voluntario) => (
                        <option key={voluntario.id} value={voluntario.id}>
                          {voluntario.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Atividade
                    </label>
                    <select
                      value={formData.atividade_id}
                      onChange={(e) => setFormData({ ...formData, atividade_id: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                      required
                    >
                      <option value="">Selecione uma atividade</option>
                      {atividades.map((atividade) => (
                        <option key={atividade.id} value={atividade.id}>
                          {getDiaLabel(atividade.dia)} - {getTurnoLabel(atividade.turno)} - {atividade.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" className="bg-ti-orange hover:bg-ti-orange/90">
                      Atribuir
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Modal de atribuição por slot */}
        {showSlotModal && selectedSlot && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
              <CardHeader className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeSlotModal}
                  className="absolute right-2 top-2 p-1 h-8 w-8 text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                  title="Fechar"
                >
                  <X className="h-4 w-4" />
                </Button>
                <CardTitle>Atribuir Atividade</CardTitle>
                <CardDescription>
                  {selectedSlot.voluntarioNome} • {getDiaLabel(selectedSlot.dia)} - {getTurnoLabel(selectedSlot.turno)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Campo de busca */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Buscar atividade por nome ou sala..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                  />
                </div>

                {/* Lista de atividades */}
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {getFilteredAtividades().length > 0 ? (
                    getFilteredAtividades().map((atividade) => (
                      <div
                        key={atividade.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleSlotAtribuicao(atividade.id)}
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{atividade.nome}</h4>
                          <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                            <span className="flex items-center">
                              <MapPin className="h-3 w-3 mr-1" />
                              {atividade.sala}
                            </span>
                            <span className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {atividade.horario_inicio} - {atividade.horario_fim}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-ti-orange border-ti-orange hover:bg-orange-50"
                        >
                          Atribuir
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-500">
                        {searchTerm ? 'Nenhuma atividade encontrada com esse termo' : 'Nenhuma atividade disponível para este período'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={closeSlotModal}>
                    Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
