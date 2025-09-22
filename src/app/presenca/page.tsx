'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Search, 
  User, 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle, 
  XCircle,
  Users,
  AlertCircle,
  ArrowLeft
} from 'lucide-react'

interface Aluno {
  id: string
  matricula: string
  nome: string
  curso?: string
}

interface Atividade {
  id: string
  nome: string
  descricao: string
  horario_inicio: string
  horario_fim: string
  sala: string
  dia: number
  turno: string
  inscritos?: number
}

interface Inscricao {
  id: string
  aluno_id: string
  atividade_id: string
  aluno: Aluno
  atividade: Atividade
}

interface Presenca {
  id: string
  matricula: string
  aluno_nome: string
  atividade_id: string
  data_presenca: string
  registrado_por: string
}

export default function PresencaPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  
  const [matricula, setMatricula] = useState('')
  const [searching, setSearching] = useState(false)
  const [aluno, setAluno] = useState<Aluno | null>(null)
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([])
  const [presencas, setPresencas] = useState<Presenca[]>([])
  const [atividadesPermitidas, setAtividadesPermitidas] = useState<Atividade[]>([])
  const [registrandoPresenca, setRegistrandoPresenca] = useState<string | null>(null)
  const [forceUpdate, setForceUpdate] = useState(0)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
      return
    }

    if (user?.tipo === 'voluntario') {
      loadAtividadesVoluntario()
    }
  }, [user, loading])

  // Forçar re-renderização quando presenças mudarem
  useEffect(() => {
    console.log(`🔄 Estado de presenças atualizado: ${presencas.length} presenças`)
    console.log(`📋 Presenças atuais:`, presencas.map(p => ({ id: p.atividade_id, matricula: p.matricula })))
  }, [presencas])

  // Buscar presenças automaticamente quando aluno for definido
  useEffect(() => {
    if (aluno && aluno.matricula) {
      console.log(`🔄 Aluno encontrado, buscando presenças para ${aluno.matricula}...`)
      recarregarPresencas()
    }
  }, [aluno])


  const loadAtividadesVoluntario = async () => {
    try {
      console.log('🔄 Carregando atividades do voluntário...')
      
      const { data: voluntarioAtividades, error } = await supabase
        .from('voluntario_atividades')
        .select(`
          atividade_id,
          atividade:atividades!atividade_id (
            id,
            nome,
            descricao,
            horario_inicio,
            horario_fim,
            sala,
            dia,
            turno,
            inscritos
          )
        `)
        .eq('voluntario_id', user?.id)

      if (error) {
        console.error('Erro ao carregar atividades do voluntário:', error)
        return
      }

      const atividades = voluntarioAtividades?.map(va => va.atividade).filter(Boolean) || []
      setAtividadesPermitidas(atividades)
      console.log(`✅ ${atividades.length} atividades carregadas para o voluntário`)

    } catch (error) {
      console.error('Erro ao carregar atividades do voluntário:', error)
    }
  }

  const buscarAluno = async () => {
    if (!matricula.trim()) {
      alert('Digite uma matrícula')
      return
    }

    try {
      setSearching(true)
      console.log(`🔍 Buscando aluno com matrícula: ${matricula}`)

      // Buscar aluno
      const { data: alunoData, error: alunoError } = await supabase
        .from('alunos')
        .select('id, matricula, nome, curso')
        .eq('matricula', matricula.trim())
        .single()

      if (alunoError || !alunoData) {
        console.log('❌ Aluno não encontrado')
        alert('Aluno não encontrado. Verifique a matrícula.')
        setAluno(null)
        setInscricoes([])
        setPresencas([])
        return
      }

      console.log('✅ Aluno encontrado:', alunoData)
      setAluno(alunoData)

      // Buscar inscrições do aluno
      console.log(`🔍 Buscando inscrições para aluno ID: ${alunoData.id}`)
      const { data: inscricoesData, error: inscricoesError } = await supabase
        .from('inscricoes')
        .select(`
          id,
          aluno_id,
          atividade_id
        `)
        .eq('aluno_id', alunoData.id)

      if (inscricoesError) {
        console.error('Erro ao buscar inscrições:', inscricoesError)
        alert('Erro ao buscar inscrições do aluno: ' + inscricoesError.message)
        return
      }

      console.log(`📋 Inscrições encontradas: ${inscricoesData?.length || 0}`)

      // Buscar atividades das inscrições
      if (inscricoesData && inscricoesData.length > 0) {
        const atividadeIds = inscricoesData.map(i => i.atividade_id)
        console.log(`🎯 Buscando atividades para IDs: ${atividadeIds.join(', ')}`)

        const { data: atividadesData, error: atividadesError } = await supabase
          .from('atividades')
          .select(`
            id,
            nome,
            descricao,
            horario_inicio,
            horario_fim,
            sala,
            dia,
            turno,
            inscritos
          `)
          .in('id', atividadeIds)

        if (atividadesError) {
          console.error('Erro ao buscar atividades:', atividadesError)
          alert('Erro ao buscar atividades: ' + atividadesError.message)
          return
        }

        console.log(`✅ Atividades encontradas: ${atividadesData?.length || 0}`)

        // Combinar inscrições com atividades
        const inscricoesComAtividades = inscricoesData.map(inscricao => ({
          ...inscricao,
          atividade: atividadesData?.find(a => a.id === inscricao.atividade_id)
        })).filter(inscricao => inscricao.atividade) // Filtrar apenas inscrições com atividades válidas

        console.log(`🔗 Inscrições combinadas: ${inscricoesComAtividades.length}`)
        setInscricoes(inscricoesComAtividades)
      } else {
        console.log('📭 Nenhuma inscrição encontrada')
        setInscricoes([])
      }


      // Buscar presenças do aluno IMEDIATAMENTE após encontrar o aluno
      console.log(`🔍 Buscando presenças para matrícula: ${matricula.trim()}`)
      const { data: presencasData, error: presencasError } = await supabaseAdmin
        .from('presencas')
        .select('*')
        .eq('matricula', matricula.trim())

      if (presencasError) {
        console.error('❌ Erro ao buscar presenças:', presencasError.message)
        setPresencas([])
      } else {
        console.log(`✅ ${presencasData?.length || 0} presenças encontradas no banco:`)
        if (presencasData && presencasData.length > 0) {
          presencasData.forEach((p, index) => {
            console.log(`  ${index + 1}. Atividade ${p.atividade_id} - ${p.data_presenca}`)
          })
        }
        // Definir presenças IMEDIATAMENTE para atualizar a UI
        setPresencas(presencasData || [])
        console.log(`🎯 Estado de presenças atualizado: ${presencasData?.length || 0} presenças`)
      }

    } catch (error: any) {
      console.error('Erro na busca:', error)
      alert('Erro ao buscar aluno: ' + error.message)
    } finally {
      setSearching(false)
    }
  }

  const registrarPresenca = async (atividadeId: string, atividadeNome: string) => {
    if (!aluno) return

    try {
      setRegistrandoPresenca(atividadeId)
      console.log(`📝 Registrando presença para ${aluno.matricula} na atividade ${atividadeId}`)

      // Verificar se já tem presença (garantir comparação de strings)
      const jaTemPresenca = presencas.some(p => String(p.atividade_id) === String(atividadeId))
      
      if (jaTemPresenca) {
        // Remover presença
        console.log('🗑️ Removendo presença...')
        const { error: deleteError } = await supabaseAdmin
          .from('presencas')
          .delete()
          .eq('matricula', aluno.matricula)
          .eq('atividade_id', atividadeId)

        if (deleteError) {
          throw new Error(`Erro ao remover presença: ${deleteError.message}`)
        }

        // Atualizar estado local IMEDIATAMENTE
        setPresencas(prev => {
          const novasPresencas = prev.filter(p => String(p.atividade_id) !== String(atividadeId))
          console.log(`🔄 Estado local atualizado: ${novasPresencas.length} presenças restantes`)
          return novasPresencas
        })
        console.log('✅ Presença removida do banco e estado local')

      } else {
        // Adicionar presença
        console.log('➕ Adicionando presença...')
        const { error: insertError } = await supabaseAdmin
          .from('presencas')
          .upsert({
            matricula: aluno.matricula,
            aluno_nome: aluno.nome,
            atividade_id: atividadeId,
            data_presenca: new Date().toISOString(),
            registrado_por: user?.nome || 'Sistema'
          }, {
            onConflict: 'matricula,atividade_id'
          })

        if (insertError) {
          throw new Error(`Erro ao registrar presença: ${insertError.message}`)
        }

        // Atualizar estado local IMEDIATAMENTE
        setPresencas(prev => {
          const novasPresencas = [...prev, {
            id: Date.now().toString(),
            matricula: aluno.matricula,
            aluno_nome: aluno.nome,
            atividade_id: atividadeId,
            data_presenca: new Date().toISOString(),
            registrado_por: user?.nome || 'Sistema'
          }]
          console.log(`🔄 Estado local atualizado: ${novasPresencas.length} presenças totais`)
          return novasPresencas
        })
        console.log('✅ Presença registrada no banco e estado local')
      }

      // Recarregar presenças do banco para garantir sincronização
      console.log('🔄 Recarregando presenças do banco para verificação...')
      await recarregarPresencas()
      
      // Forçar re-renderização da UI
      setForceUpdate(prev => prev + 1)
      console.log('🔄 UI forçada a atualizar')

    } catch (error: any) {
      console.error('Erro ao registrar presença:', error)
      alert('Erro ao registrar presença: ' + error.message)
    } finally {
      setRegistrandoPresenca(null)
    }
  }

  const recarregarPresencas = async () => {
    if (!aluno) {
      console.log('⚠️ Não é possível recarregar presenças: aluno não encontrado')
      return
    }

    try {
      console.log(`🔄 Recarregando presenças para ${aluno.matricula}...`)
      const { data: presencasData, error: presencasError } = await supabaseAdmin
        .from('presencas')
        .select('*')
        .eq('matricula', aluno.matricula)

      if (presencasError) {
        console.error('❌ Erro ao recarregar presenças:', presencasError.message)
        return
      }

      console.log(`✅ ${presencasData?.length || 0} presenças recarregadas do banco:`)
      if (presencasData && presencasData.length > 0) {
        presencasData.forEach((p, index) => {
          console.log(`  ${index + 1}. Atividade ${p.atividade_id} - ${p.data_presenca}`)
        })
      }
      
      setPresencas(presencasData || [])
      console.log(`🎯 Estado de presenças atualizado: ${presencasData?.length || 0} presenças`)
      
      // Forçar re-renderização da UI
      setForceUpdate(prev => prev + 1)
      console.log('🔄 UI forçada a atualizar após recarregar presenças')
      
    } catch (error) {
      console.error('❌ Erro ao recarregar presenças:', error)
    }
  }

  const podeRegistrarPresenca = (atividadeId: string) => {
    if (user?.tipo === 'admin') return true
    
    if (user?.tipo === 'voluntario') {
      return atividadesPermitidas.some(a => a.id === atividadeId)
    }
    
    return false
  }

  const getStatusPresenca = (atividadeId: string) => {
    // Converter para string para garantir comparação correta
    const atividadeIdStr = String(atividadeId)
    const presenca = presencas.find(p => String(p.atividade_id) === atividadeIdStr)
    const status = presenca ? 'presente' : 'ausente'
    console.log(`🔍 Status presença atividade ${atividadeId}: ${status}`)
    console.log(`   - Total de presenças no estado: ${presencas.length}`)
    console.log(`   - Presenças disponíveis:`, presencas.map(p => p.atividade_id))
    console.log(`   - Presença encontrada:`, presenca ? 'SIM' : 'NÃO')
    console.log(`   - Comparando: "${atividadeIdStr}" com:`, presencas.map(p => `"${p.atividade_id}"`))
    return status
  }

  const getDayLabel = (dia: number) => {
    return dia === 1 ? 'Dia 1 (22/09)' : 'Dia 2 (23/09)'
  }

  const getTurnoLabel = (turno: string) => {
    return turno === 'matutino' ? 'Matutino' : 'Noturno'
  }

  const formatTime = (time: string) => {
    return time.substring(0, 5) // Remove segundos
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-500">Carregando...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {user.tipo === 'admin' ? 'Registro de Presença' : 'Registro de Presença - Voluntário'}
            </h1>
            <p className="text-gray-600">
              {user.tipo === 'admin' 
                ? 'Digite a matrícula do aluno para registrar presença em qualquer atividade'
                : 'Digite a matrícula do aluno para registrar presença nas suas atividades'
              }
            </p>
          </div>
          
          {user.tipo === 'voluntario' && (
            <Button
              onClick={() => router.push('/voluntario')}
              variant="outline"
              className="flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar para Voluntário
            </Button>
          )}
        </div>
      </div>

      {/* Busca de Aluno */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="w-5 h-5 mr-2" />
            Buscar Aluno
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="matricula">Matrícula do Aluno</Label>
              <Input
                id="matricula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value.toUpperCase())}
                placeholder="Ex: UC25100338"
                className="mt-1"
                onKeyPress={(e) => e.key === 'Enter' && buscarAluno()}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={buscarAluno}
                disabled={searching || !matricula.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {searching ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Buscando...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Buscar
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Informações do Aluno */}
      {aluno && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Informações do Aluno
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Matrícula</Label>
                <p className="text-lg font-semibold">{aluno.matricula}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Nome</Label>
                <p className="text-lg font-semibold">{aluno.nome}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Curso</Label>
                <p className="text-lg font-semibold">{aluno.curso || 'Não informado'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Atividades do Aluno */}
      {inscricoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Atividades Inscritas ({inscricoes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {inscricoes.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-2" />
                  <p className="text-sm text-blue-800">
                    <strong>Dica:</strong> Clique em qualquer atividade para registrar ou remover a presença do aluno.
                  </p>
                </div>
              </div>
            )}
            <div className="space-y-4">
              {inscricoes.map((inscricao) => {
                const atividade = inscricao.atividade
                const statusPresenca = getStatusPresenca(atividade.id)
                const podeRegistrar = podeRegistrarPresenca(atividade.id)
                const isRegistrando = registrandoPresenca === atividade.id

                return (
                  <div
                    key={`${inscricao.id}-${forceUpdate}`}
                    className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md ${
                      statusPresenca === 'presente' 
                        ? 'bg-green-50 border-green-200 hover:bg-green-100' 
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    } ${podeRegistrar ? 'hover:scale-[1.02]' : 'cursor-not-allowed opacity-60'}`}
                    onClick={() => {
                      if (podeRegistrar && !isRegistrando) {
                        registrarPresenca(atividade.id, atividade.nome)
                      }
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {atividade.nome}
                          </h3>
                          <Badge 
                            variant={statusPresenca === 'presente' ? 'default' : 'secondary'}
                            className={statusPresenca === 'presente' ? 'bg-green-100 text-green-800' : ''}
                          >
                            {statusPresenca === 'presente' ? '✓ Presente' : '✗ Ausente'}
                          </Badge>
                          {podeRegistrar && (
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              isRegistrando 
                                ? 'text-orange-600 bg-orange-100' 
                                : 'text-blue-600 bg-blue-100'
                            }`}>
                              {isRegistrando ? 'Processando...' : 'Clique para alterar'}
                            </span>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-2" />
                            {getDayLabel(atividade.dia)} • {getTurnoLabel(atividade.turno)}
                          </div>
                          <div className="flex items-center">
                            <Clock className="w-4 h-4 mr-2" />
                            {formatTime(atividade.horario_inicio)} - {formatTime(atividade.horario_fim)}
                          </div>
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2" />
                            {atividade.sala}
                          </div>
                        </div>

                        {atividade.descricao && (
                          <p className="text-sm text-gray-600 mt-2">
                            {atividade.descricao}
                          </p>
                        )}
                      </div>

                      <div className="ml-4 flex items-center">
                        {podeRegistrar ? (
                          <div className={`flex items-center text-sm px-3 py-2 rounded-full ${
                            statusPresenca === 'presente' 
                              ? 'text-red-600 bg-red-100' 
                              : 'text-green-600 bg-green-100'
                          }`}>
                            {isRegistrando ? (
                              <>
                                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                                Processando...
                              </>
                            ) : statusPresenca === 'presente' ? (
                              <>
                                <XCircle className="w-4 h-4 mr-2" />
                                Clique para remover presença
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Clique para registrar presença
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-full">
                            <AlertCircle className="w-4 h-4 mr-2" />
                            Não autorizado
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mensagem quando não há inscrições */}
      {aluno && inscricoes.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Nenhuma atividade encontrada
            </h3>
            <p className="text-gray-500">
              Este aluno não está inscrito em nenhuma atividade.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Informações de permissão para voluntários */}
      {user.tipo === 'voluntario' && atividadesPermitidas.length > 0 && (
        <Card className="mt-6">
          <CardContent className="p-4 bg-blue-50 border-blue-200">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900 mb-1">
                  Suas Atividades Atribuídas
                </h4>
                <p className="text-sm text-blue-800">
                  Você pode registrar presença apenas nas atividades que foram atribuídas a você:
                </p>
                <ul className="mt-2 text-sm text-blue-800">
                  {atividadesPermitidas.map(atividade => (
                    <li key={atividade.id} className="flex items-center">
                      <span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>
                      {atividade.nome} - {getDayLabel(atividade.dia)} • {getTurnoLabel(atividade.turno)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
