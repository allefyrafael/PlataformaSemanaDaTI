'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Users, 
  Clock,
  MapPin,
  Filter,
  Calendar,
  Upload,
  FileText,
  Eye,
  Download,
  Edit
} from 'lucide-react'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { Atividade } from '@/types/database'
import { formatTime, getDayLabel, getTurnoLabel, getStatusColor, isActivityLive } from '@/lib/utils'
import { countCsvAndUpdateInscritos } from '@/lib/simple-csv-count'

export default function AtividadesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [filteredAtividades, setFilteredAtividades] = useState<Atividade[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterDay, setFilterDay] = useState<number | null>(null)
  const [filterTurno, setFilterTurno] = useState<string | null>(null)
  const [uploadingCsv, setUploadingCsv] = useState<string | null>(null)
  const [csvData, setCsvData] = useState<{ra: string, nome: string, presente?: boolean}[]>([])
  const [showCsvModal, setShowCsvModal] = useState(false)
  const [selectedAtividade, setSelectedAtividade] = useState<Atividade | null>(null)
  const [presencas, setPresencas] = useState<Set<string>>(new Set())
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadAtividades()
    }
  }, [user])

  useEffect(() => {
    filterAtividades()
  }, [atividades, searchTerm, filterDay, filterTurno])

  // Inicializar filteredAtividades quando atividades carregam
  useEffect(() => {
    if (atividades.length > 0 && filteredAtividades.length === 0) {
      setFilteredAtividades(atividades)
    }
  }, [atividades])

  const loadAtividades = async () => {
    try {
      setLoadingData(true)
      const { data, error } = await supabase
        .from('atividades')
        .select('*, inscritos')
        .order('dia')
        .order('turno')
        .order('horario_inicio')

      if (error) throw error
      
      console.log('Atividades carregadas do banco:', data?.map(a => ({
        id: a.id,
        nome: a.nome,
        dia: a.dia,
        turno: a.turno,
        inscritos: a.inscritos
      })))
      
      // Verificar atividades com inscritos
      const atividadesComInscritos = data?.filter(a => a.inscritos && a.inscritos > 0) || []
      console.log('🎯 Atividades COM inscritos:', atividadesComInscritos.map(a => ({
        nome: a.nome,
        dia: a.dia,
        turno: a.turno,
        inscritos: a.inscritos
      })))
      
      setAtividades(data || [])
      
      // Sincronizar vagas_ocupadas com CSVs existentes em background
      // Não aguardar para não bloquear o carregamento
      // syncAtividadesWithCsv(data || []) // Desabilitado temporariamente para teste
    } catch (error) {
      console.error('Erro ao carregar atividades:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const syncAtividadesWithCsv = async (atividades: Atividade[]) => {
    try {
      setSyncing(true)
      
      // Primeiro, listar todos os arquivos CSV existentes no bucket
      const { data: files, error: listError } = await supabaseAdmin.storage
        .from('csv-files')
        .list('', {
          limit: 1000,
          sortBy: { column: 'name', order: 'asc' }
        })

      if (listError) {
        console.error('Erro ao listar arquivos CSV:', listError)
        return
      }

      // Criar um mapa dos arquivos CSV existentes
      const csvFiles = new Set(
        files?.map(file => file.name) || []
      )
      
      console.log('Arquivos CSV encontrados no storage:', Array.from(csvFiles))

      // Processar apenas atividades que têm CSV
      for (const atividade of atividades) {
        const fileName = `atividade-${atividade.id}/inscricoes.csv`
        
        // Verificar se o arquivo existe antes de tentar baixar
        if (!csvFiles.has(fileName)) {
          continue
        }

        try {
          const { data, error } = await supabaseAdmin.storage
            .from('csv-files')
            .download(fileName)

          if (error) {
            console.warn(`Erro ao baixar CSV para atividade ${atividade.id}:`, error.message)
            continue
          }

          if (data) {
            // Processar CSV para contar inscrições
            const arrayBuffer = await data.arrayBuffer()
            const decoder = new TextDecoder('latin1')
            const text = decoder.decode(arrayBuffer)
            const lines = text.split('\n')
            
            let csvCount = 0
            for (let i = 1; i < lines.length; i++) {
              const line = lines[i].trim()
              if (line) {
                const columns = line.split(';')
                if (columns.length > 24) {
                  const ra = columns[8]?.trim()
                  const nome = columns[24]?.trim()
                  if (ra && nome) {
                    csvCount++
                  }
                }
              }
            }

            // Atualizar se o número for diferente
            console.log(`Atividade ${atividade.id} (${atividade.nome}): CSV tem ${csvCount} inscrições, banco tem ${atividade.vagas_ocupadas}`)
            
            if (atividade.vagas_ocupadas !== csvCount) {
              console.log(`Atualizando atividade ${atividade.id} para ${csvCount} inscrições`)
              
              const { error: updateError } = await supabase
                .from('atividades')
                .update({ vagas_ocupadas: csvCount })
                .eq('id', atividade.id)

              if (updateError) {
                console.error(`Erro ao atualizar atividade ${atividade.id}:`, updateError)
              } else {
                console.log(`Atividade ${atividade.id} atualizada com sucesso`)
              }

              // Atualizar estado local
              setAtividades(prev => 
                prev.map(a => 
                  a.id === atividade.id 
                    ? { ...a, vagas_ocupadas: csvCount }
                    : a
                )
              )
            }
          }
        } catch (error) {
          console.warn(`Erro ao processar CSV para atividade ${atividade.id}:`, error)
          continue
        }
      }
    } catch (error) {
      console.error('Erro ao sincronizar atividades com CSV:', error)
    } finally {
      setSyncing(false)
    }
  }

  const filterAtividades = () => {
    console.log('🔍 Aplicando filtros:', { 
      totalAtividades: atividades.length, 
      searchTerm, 
      filterDay, 
      filterTurno 
    })

    // Verificar atividades com inscritos antes do filtro
    const atividadesComInscritos = atividades.filter(a => a.inscritos && a.inscritos > 0)
    console.log('🎯 Atividades COM inscritos antes do filtro:', atividadesComInscritos.map(a => ({
      nome: a.nome,
      dia: a.dia,
      turno: a.turno,
      inscritos: a.inscritos
    })))

    let filtered = [...atividades] // Criar uma cópia para evitar mutação

    // Aplicar filtro de busca
    if (searchTerm && searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim()
      filtered = filtered.filter(atividade => 
        atividade.nome.toLowerCase().includes(searchLower) ||
        atividade.sala.toLowerCase().includes(searchLower) ||
        (atividade.professor_responsavel && atividade.professor_responsavel.toLowerCase().includes(searchLower))
      )
      console.log(`📝 Após filtro de busca "${searchTerm}": ${filtered.length} atividades`)
    }

    // Aplicar filtro de dia
    if (filterDay !== null && filterDay !== undefined) {
      console.log(`🔍 Comparando dias - Filtro: ${filterDay} (${typeof filterDay})`)
      console.log('Dias das atividades:', filtered.map(a => `${a.nome}: dia ${a.dia} (${typeof a.dia})`).slice(0, 3))
      
      filtered = filtered.filter(atividade => {
        const match = atividade.dia === filterDay
        if (!match) {
          console.log(`❌ ${atividade.nome}: dia ${atividade.dia} !== ${filterDay}`)
        }
        return match
      })
      console.log(`📅 Após filtro dia ${filterDay}: ${filtered.length} atividades`)
    }

    // Aplicar filtro de turno
    if (filterTurno && filterTurno.trim()) {
      console.log(`🔍 Comparando turnos - Filtro: "${filterTurno}"`)
      console.log('Turnos das atividades:', filtered.map(a => `${a.nome}: "${a.turno}"`).slice(0, 3))
      
      filtered = filtered.filter(atividade => {
        const match = atividade.turno === filterTurno
        if (!match) {
          console.log(`❌ ${atividade.nome}: "${atividade.turno}" !== "${filterTurno}"`)
        }
        return match
      })
      console.log(`🌅 Após filtro turno "${filterTurno}": ${filtered.length} atividades`)
    }

    // Verificar atividades com inscritos após o filtro
    const atividadesComInscritosFiltradas = filtered.filter(a => a.inscritos && a.inscritos > 0)
    console.log('🎯 Atividades COM inscritos APÓS filtro:', atividadesComInscritosFiltradas.map(a => ({
      nome: a.nome,
      dia: a.dia,
      turno: a.turno,
      inscritos: a.inscritos
    })))

    console.log('✅ Resultado final do filtro:', filtered.length)
    setFilteredAtividades(filtered)
  }

  const clearAllFilters = () => {
    console.log('🧹 Limpando todos os filtros')
    setSearchTerm('')
    setFilterDay(null)
    setFilterTurno(null)
  }

  const handleTogglePresenca = async (alunoIndex: number) => {
    if (!selectedAtividade) return

    try {
      // Atualizar estado local
      const newCsvData = [...csvData]
      newCsvData[alunoIndex].presente = !newCsvData[alunoIndex].presente
      setCsvData(newCsvData)

      const aluno = newCsvData[alunoIndex]
      console.log(`📝 ${aluno.presente ? 'Registrando' : 'Removendo'} presença para ${aluno.ra} - ${aluno.nome}`)

      // Salvar no banco de dados e atualizar estado local de presenças
      try {
        if (aluno.presente) {
          // Inserir presença
          const { error } = await supabaseAdmin
            .from('presencas')
            .upsert({
              matricula: aluno.ra,
              aluno_nome: aluno.nome,
              atividade_id: selectedAtividade.id,
              data_presenca: new Date().toISOString(),
              registrado_por: user?.nome || 'Admin'
            }, {
              onConflict: 'matricula,atividade_id'
            })

          if (error) {
            console.warn('Aviso: Não foi possível salvar no banco:', error.message)
            // Reverter estado local se falhou no banco
            const revertCsvData = [...csvData]
            revertCsvData[alunoIndex].presente = false
            setCsvData(revertCsvData)
          } else {
            console.log('✅ Presença salva no banco de dados')
            // Atualizar estado local de presenças para sincronização
            setPresencas(prev => new Set([...prev, aluno.ra]))
          }
        } else {
          // Remover presença
          const { error } = await supabaseAdmin
            .from('presencas')
            .delete()
            .eq('matricula', aluno.ra)
            .eq('atividade_id', selectedAtividade.id)

          if (error) {
            console.warn('Aviso: Não foi possível remover do banco:', error.message)
            // Reverter estado local se falhou no banco
            const revertCsvData = [...csvData]
            revertCsvData[alunoIndex].presente = true
            setCsvData(revertCsvData)
          } else {
            console.log('✅ Presença removida do banco de dados')
            // Atualizar estado local de presenças para sincronização
            setPresencas(prev => {
              const newSet = new Set(prev)
              newSet.delete(aluno.ra)
              return newSet
            })
          }
        }
      } catch (dbError) {
        console.warn('Aviso: Erro ao acessar banco de dados:', dbError)
        // Reverter estado local se falhou
        const revertCsvData = [...csvData]
        revertCsvData[alunoIndex].presente = !aluno.presente
        setCsvData(revertCsvData)
      }

      console.log(`✅ Presença ${aluno.presente ? 'registrada' : 'removida'} (estado local)`)

    } catch (error: any) {
      console.error('Erro ao alterar presença:', error)
      alert('Erro ao alterar presença: ' + error.message)
    }
  }

  const handleDeleteAtividade = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta atividade?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('atividades')
        .delete()
        .eq('id', id)

      if (error) throw error
      
      setAtividades(prev => prev.filter(a => a.id !== id))
    } catch (error) {
      console.error('Erro ao excluir atividade:', error)
      alert('Erro ao excluir atividade')
    }
  }

  const handleCsvUpload = async (atividadeId: string, file: File) => {
    try {
      console.log(`🚀 Iniciando upload CSV para atividade ID: ${atividadeId}`)
      
      // Verificar se a atividade existe na lista local
      const atividadeLocal = atividades.find(a => a.id === atividadeId)
      if (atividadeLocal) {
        console.log(`📋 Atividade encontrada localmente:`, {
          id: atividadeLocal.id,
          nome: atividadeLocal.nome,
          inscritosAtuais: atividadeLocal.inscritos
        })
      } else {
        console.warn(`⚠️ Atividade ${atividadeId} não encontrada na lista local`)
      }
      
      setUploadingCsv(atividadeId)
      
      // Processar CSV com encoding correto
      const arrayBuffer = await file.arrayBuffer()
      const decoder = new TextDecoder('latin1')
      const text = decoder.decode(arrayBuffer)

      console.log(`📁 Importando CSV para atividade ${atividadeId}`)
      console.log(`📊 Tamanho do arquivo: ${file.size} bytes`)
      console.log(`📝 Primeiras linhas do CSV:`, text.split('\n').slice(0, 3))
      
      // Contar registros e atualizar campo inscritos
      const result = await countCsvAndUpdateInscritos(atividadeId, text)
      
      console.log(`📋 Resultado da contagem:`, {
        success: result.success,
        inscritosContados: result.inscritosContados,
        errors: result.errors
      })
      
      if (!result.success) {
        throw new Error(result.errors.join(', '))
      }

      // Upload para Supabase Storage (backup)
      const fileName = `atividade-${atividadeId}/inscricoes.csv`
      const { error: uploadError } = await supabaseAdmin.storage
        .from('csv-files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        console.warn('Erro ao fazer backup no storage:', uploadError)
        // Não falhar por causa do storage
      }

      console.log(`✅ CSV processado com sucesso: ${result.inscritosContados} inscritos contabilizados`)

      // Atualizar a lista local de atividades
      setAtividades(prev => 
        prev.map(a => 
          a.id === atividadeId 
            ? { ...a, inscritos: result.inscritosContados }
            : a
        )
      )

      alert(`✅ CSV processado com sucesso! ${result.inscritosContados} inscritos contabilizados.`)
      
    } catch (error) {
      console.error('Erro ao fazer upload do CSV:', error)
      alert(`Erro ao fazer upload do CSV: ${error}`)
    } finally {
      setUploadingCsv(null)
    }
  }

  const loadPresencas = async (atividadeId: string) => {
    try {
      console.log(`🔄 Carregando presenças para atividade ${atividadeId}`)
      
      const { data, error } = await supabaseAdmin
        .from('presencas')
        .select('matricula, aluno_nome, data_presenca')
        .eq('atividade_id', atividadeId)

      if (error) {
        console.warn('❌ Erro ao carregar presenças:', error.message)
        setPresencas(new Set())
        return new Set()
      }
      
      const presencaSet = new Set(data?.map(p => p.matricula) || [])
      setPresencas(presencaSet)
      
      console.log(`✅ ${data?.length || 0} presenças carregadas do banco:`)
      if (data && data.length > 0) {
        data.forEach((p, index) => {
          console.log(`  ${index + 1}. ${p.matricula} - ${p.aluno_nome}`)
        })
      } else {
        console.log('  Nenhuma presença encontrada')
      }
      
      return presencaSet
    } catch (error) {
      console.error('❌ Erro crítico ao carregar presenças:', error)
      setPresencas(new Set())
      return new Set()
    }
  }

  const handleViewCsv = async (atividade: Atividade) => {
    try {
      const fileName = `atividade-${atividade.id}/inscricoes.csv`
      const { data, error } = await supabaseAdmin.storage
        .from('csv-files')
        .download(fileName)

      if (error) {
        if (error.message.includes('Object not found')) {
          alert('Nenhum arquivo CSV encontrado para esta atividade.')
          return
        }
        throw error
      }

      // Processar arquivo baixado com encoding correto
      const arrayBuffer = await data.arrayBuffer()
      const decoder = new TextDecoder('latin1') // Usar latin1 para decodificar corretamente
      const text = decoder.decode(arrayBuffer)
      const lines = text.split('\n')
      const csvData: {ra: string, nome: string, presente?: boolean}[] = []
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim()
        if (line) {
          const columns = line.split(';')
          if (columns.length > 24) {
            const ra = columns[8]?.trim()
            const nome = columns[24]?.trim()
            if (ra && nome) {
              csvData.push({ ra, nome, presente: false }) // Inicialmente todos ausentes
            }
          }
        }
      }

      // Carregar presenças da atividade SEMPRE do banco
      console.log(`🔄 Carregando presenças para atividade ${atividade.id}...`)
      const presencasMap = await loadPresencas(atividade.id)
      
      // Marcar alunos presentes baseado APENAS nas presenças do banco
      csvData.forEach(aluno => {
        aluno.presente = presencasMap.has(aluno.ra)
      })
      
      console.log(`📊 Resultado do carregamento:`)
      console.log(`- Total de alunos: ${csvData.length}`)
      console.log(`- Presenças no banco: ${presencasMap.size}`)
      console.log(`- Alunos presentes: ${csvData.filter(a => a.presente).length}`)
      
      // Atualizar inscritos se necessário
      if (atividade.inscritos !== csvData.length) {
        const { error: updateError } = await supabase
          .from('atividades')
          .update({ inscritos: csvData.length })
          .eq('id', atividade.id)

        if (!updateError) {
          // Atualizar a lista local de atividades
          setAtividades(prev => 
            prev.map(a => 
              a.id === atividade.id 
                ? { ...a, inscritos: csvData.length }
                : a
            )
          )
        }
      }
      
      // Usar dados já processados com presença
      setCsvData(csvData)
      setSelectedAtividade(atividade)
      setShowCsvModal(true)
      
    } catch (error) {
      console.error('Erro ao visualizar CSV:', error)
      alert('Erro ao carregar arquivo CSV')
    }
  }

  const handleDownloadCsv = async (atividade: Atividade) => {
    try {
      const fileName = `atividade-${atividade.id}/inscricoes.csv`
      const { data, error } = await supabaseAdmin.storage
        .from('csv-files')
        .download(fileName)

      if (error) {
        if (error.message.includes('Object not found')) {
          alert('Nenhum arquivo CSV encontrado para esta atividade.')
          return
        }
        throw error
      }

      // Criar link de download
      const url = window.URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = `inscricoes_${atividade.nome.replace(/[^a-zA-Z0-9]/g, '_')}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
    } catch (error) {
      console.error('Erro ao baixar CSV:', error)
      alert('Erro ao baixar arquivo CSV')
    }
  }

  const handleEditAtividade = (atividade: Atividade) => {
    router.push(`/admin/atividades/${atividade.id}`)
  }

  if (loading || loadingData) {
    return (
      <AdminLayout currentPage="atividades">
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
    <AdminLayout currentPage="atividades">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Atividades</h2>
            <p className="text-gray-600">
              Gerencie as atividades da Semana da TI
              {syncing && (
                <span className="ml-2 text-ti-orange text-sm">
                  <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-ti-orange mr-1"></div>
                  Sincronizando dados...
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                console.log('Forçando sincronização...')
                syncAtividadesWithCsv(atividades)
              }}
              disabled={syncing}
            >
              {syncing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-ti-orange mr-2"></div>
                  Sincronizando...
                </>
              ) : (
                'Sincronizar'
              )}
            </Button>
            <Button onClick={() => router.push('/admin/atividades/nova')}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Atividade
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <Card>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar atividades..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <select
                value={filterDay || ''}
                onChange={(e) => setFilterDay(e.target.value ? Number(e.target.value) : null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Todos os dias</option>
                <option value="1">Dia 1 (22/09)</option>
                <option value="2">Dia 2 (23/09)</option>
              </select>

              <select
                value={filterTurno || ''}
                onChange={(e) => setFilterTurno(e.target.value || null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Todos os turnos</option>
                <option value="matutino">Matutino</option>
                <option value="noturno">Noturno</option>
              </select>

              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm('')
                  setFilterDay(null)
                  setFilterTurno(null)
                }}
              >
                <Filter className="h-4 w-4 mr-2" />
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Lista de atividades */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAtividades.map((atividade) => {
            const status = isActivityLive(atividade)
            const statusColor = getStatusColor(status)

            return (
              <Card key={atividade.id} className="h-full flex flex-col hover:shadow-lg transition-shadow duration-200">
                <CardHeader className="pb-3 flex-shrink-0">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className={`status-badge ${statusColor} text-xs px-2 py-1 rounded-full`}>
                          {status === 'ao_vivo' ? 'Ao Vivo' : 
                           status === 'finalizada' ? 'Finalizada' : 'Em Breve'}
                        </span>
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded whitespace-nowrap">
                          {getDayLabel(atividade.dia)} • {getTurnoLabel(atividade.turno)}
                        </span>
                      </div>
                      <CardTitle className="text-lg text-ti-blue line-clamp-2 leading-tight">
                        {atividade.nome}
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 flex-1 flex flex-col">
                  <div className="space-y-2 text-sm flex-shrink-0">
                    <div className="flex items-center text-gray-600">
                      <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span className="truncate">{formatTime(atividade.horario_inicio)} - {formatTime(atividade.horario_fim)}</span>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span className="truncate">{atividade.sala}</span>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span>{atividade.inscritos || 0} inscritos</span>
                    </div>
                  </div>

                  {atividade.professor_responsavel && (
                    <div className="text-sm text-gray-600 flex-shrink-0">
                      <strong>Professor:</strong> <span className="truncate block">{atividade.professor_responsavel}</span>
                    </div>
                  )}

                  {atividade.descricao && (
                    <p className="text-sm text-gray-700 line-clamp-3 flex-1">
                      {atividade.descricao}
                    </p>
                  )}

                  {/* Botões de CSV */}
                  <div className="space-y-2 pt-3 border-t flex-shrink-0">
                    <div className="grid grid-cols-3 gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditAtividade(atividade)}
                        className="text-xs"
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewCsv(atividade)}
                        className="text-xs"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Ver CSV
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadCsv(atividade)}
                        className="text-xs"
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Baixar
                      </Button>
                    </div>
                    
                    <div className="relative">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            handleCsvUpload(atividade.id, file)
                            e.target.value = '' // Reset input
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={uploadingCsv === atividade.id}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs"
                        disabled={uploadingCsv === atividade.id}
                      >
                        {uploadingCsv === atividade.id ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-ti-orange mr-1"></div>
                            Enviando...
                          </>
                        ) : (
                          <>
                            <Upload className="h-3 w-3 mr-1" />
                            Upload CSV
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Botões de ação */}
                  <div className="flex gap-2 pt-2 border-t flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/atividades/${atividade.id}`)}
                      className="flex-1 text-xs"
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteAtividade(atividade.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {filteredAtividades.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500 text-lg">
                {atividades.length === 0 
                  ? 'Nenhuma atividade cadastrada ainda'
                  : 'Nenhuma atividade encontrada com os filtros aplicados'
                }
              </p>
              {atividades.length === 0 && (
                <Button 
                  className="mt-4"
                  onClick={() => router.push('/admin/atividades/nova')}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Cadastrar Primeira Atividade
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Estatísticas */}
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-ti-blue">{atividades.length}</p>
                <p className="text-sm text-gray-600">Total</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-ti-orange">
                  {atividades.filter(a => a.dia === 1).length}
                </p>
                <p className="text-sm text-gray-600">Dia 1</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-ti-success">
                  {atividades.filter(a => a.dia === 2).length}
                </p>
                <p className="text-sm text-gray-600">Dia 2</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-purple-600">
                  {atividades.reduce((sum, a) => sum + (a.inscritos || 0), 0)}
                </p>
                <p className="text-sm text-gray-600">Inscritos</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Modal para visualizar CSV */}
        {showCsvModal && selectedAtividade && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
              <div className="flex justify-between items-center p-6 border-b">
                <div>
                  <h3 className="text-xl font-bold text-ti-blue">
                    Lista de Inscrições
                  </h3>
                  <p className="text-gray-600 mt-1">{selectedAtividade.nome}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCsvModal(false)}
                >
                  ✕
                </Button>
              </div>
              
              {/* Estatísticas */}
              <div className="p-6 border-b bg-gradient-to-r from-ti-orange to-ti-blue">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center text-white">
                    <div className="text-4xl font-bold mb-2">{csvData.length}</div>
                    <div className="text-lg font-medium">Total de Inscritos</div>
                    <div className="text-sm opacity-90">Alunos cadastrados</div>
                  </div>
                  <div className="text-center text-white">
                    <div className="text-4xl font-bold mb-2 text-green-300">
                      {csvData.filter(aluno => aluno.presente).length}
                    </div>
                    <div className="text-lg font-medium">Presentes</div>
                    <div className="text-sm opacity-90">
                      {csvData.length > 0 
                        ? `${Math.round((csvData.filter(aluno => aluno.presente).length / csvData.length) * 100)}% de presença`
                        : '0% de presença'
                      }
                    </div>
                  </div>
                  <div className="text-center text-white">
                    <div className="text-4xl font-bold mb-2 text-red-300">
                      {csvData.filter(aluno => !aluno.presente).length}
                    </div>
                    <div className="text-lg font-medium">Ausentes</div>
                    <div className="text-sm opacity-90">
                      {csvData.length > 0 
                        ? `${Math.round((csvData.filter(aluno => !aluno.presente).length / csvData.length) * 100)}% de ausência`
                        : '0% de ausência'
                      }
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 overflow-auto p-6">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-gray-200">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border border-gray-200 px-4 py-3 text-left font-medium text-ti-blue">#</th>
                        <th className="border border-gray-200 px-4 py-3 text-left font-medium text-ti-blue">RA</th>
                        <th className="border border-gray-200 px-4 py-3 text-left font-medium text-ti-blue">Nome</th>
                        <th className="border border-gray-200 px-4 py-3 text-center font-medium text-ti-blue">Presença</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvData.map((aluno, index) => (
                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                          <td className="border border-gray-200 px-4 py-3 text-center font-medium text-gray-600">
                            {index + 1}
                          </td>
                          <td className="border border-gray-200 px-4 py-3 font-mono text-sm">
                            {aluno.ra}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {aluno.nome}
                          </td>
                          <td className="border border-gray-200 px-4 py-3 text-center">
                            <button
                              onClick={() => handleTogglePresenca(index)}
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 hover:scale-105 hover:shadow-md cursor-pointer ${
                                aluno.presente 
                                  ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                              }`}
                              title={`Clique para marcar como ${aluno.presente ? 'ausente' : 'presente'}`}
                            >
                              {aluno.presente ? '✓ Presente' : '✗ Ausente'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="flex justify-between items-center p-6 border-t bg-gray-50">
                <div className="text-sm text-gray-600">
                  Última atualização: {new Date().toLocaleString('pt-BR')}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowCsvModal(false)}
                  >
                    Fechar
                  </Button>
                  <Button
                    onClick={() => handleDownloadCsv(selectedAtividade)}
                    className="bg-ti-orange hover:bg-ti-orange/90"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Baixar CSV
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
