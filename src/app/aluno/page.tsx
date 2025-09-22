'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  ArrowLeft, 
  Search, 
  User, 
  Calendar,
  MapPin,
  Clock,
  QrCode,
  Download,
  Printer,
  CheckCircle,
  AlertCircle,
  Users,
  Smartphone,
  GraduationCap,
  Star,
  Sparkles
} from 'lucide-react'
import Link from 'next/link'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { QRCodeService } from '@/lib/qrcode'
import { validateMatricula, formatTime, getDayLabel, getTurnoLabel, getStatusColor, isActivityLive } from '@/lib/utils'
import { buscarAlunoPorMatricula } from '@/lib/csv-import'

interface StudentData {
  aluno: {
    id: string
    nome: string
    matricula: string
    curso?: string
  }
  atividades: Array<{
    id: string
    nome: string
    sala: string
    horario_inicio: string
    horario_fim: string
    dia: number
    turno: 'matutino' | 'noturno'
    inscricao_id: string
    presenca: {
      id: string
      data_presenca: string
    } | null
  }>
}

export default function AlunoPage() {
  const router = useRouter()
  const [matricula, setMatricula] = useState('')
  const [studentData, setStudentData] = useState<StudentData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null)
  const [qrCodes, setQrCodes] = useState<{ [key: string]: string }>({})
  const [showWaitlistForm, setShowWaitlistForm] = useState(false)
  const [waitlistData, setWaitlistData] = useState({
    nome: '',
    email: '',
    curso: ''
  })
  const [conflictActivities, setConflictActivities] = useState<any[]>([])
  const [showConflictModal, setShowConflictModal] = useState(false)
  const [searchProgress, setSearchProgress] = useState({ current: 0, total: 0 })

  const handleSearch = async () => {
    if (!matricula.trim()) {
      setError('Digite uma matrícula')
      return
    }

    if (!validateMatricula(matricula)) {
      setError('Formato de matrícula inválido. Use o formato UC12345678')
      return
    }

    setLoading(true)
    setError('')
    setStudentData(null)
    setShowWaitlistForm(false)

    try {
      const matriculaUpper = matricula.toUpperCase()
      
      console.log(`🔍 Buscando matrícula: ${matriculaUpper}`)
      
      // NOVA IMPLEMENTAÇÃO: Buscar diretamente no banco de dados
      const alunoData = await buscarAlunoPorMatricula(matriculaUpper)
      
      if (!alunoData) {
        console.log(`❌ Matrícula ${matriculaUpper} não encontrada no banco de dados`)
        setShowWaitlistForm(true)
        setWaitlistData(prev => ({ ...prev, matricula: matriculaUpper }))
        setError('Matrícula não encontrada em nenhuma atividade. Você pode se cadastrar na lista de espera.')
        return
      }

      console.log(`✅ Aluno encontrado: ${alunoData.nome}`)
      console.log(`📚 Atividades inscritas: ${alunoData.inscricoes?.length || 0}`)

      // Processar atividades do aluno
      const atividadesComPresenca = alunoData.inscricoes?.map(inscricao => ({
        id: inscricao.atividades.id,
        nome: inscricao.atividades.nome,
        sala: inscricao.atividades.sala,
        horario_inicio: inscricao.atividades.horario_inicio,
        horario_fim: inscricao.atividades.horario_fim,
        dia: inscricao.atividades.dia,
        turno: inscricao.atividades.turno,
        inscricao_id: inscricao.id,
        presenca: null // Será preenchido abaixo
      })) || []

      // Buscar presenças do aluno
      if (atividadesComPresenca.length > 0) {
        const presencasPromises = atividadesComPresenca.map(atividade =>
          supabase
            .from('presencas')
            .select('*')
            .eq('atividade_id', atividade.id)
            .eq('aluno_id', alunoData.id)
            .single()
        )

        const presencasResults = await Promise.all(presencasPromises)
        
        presencasResults.forEach((result, index) => {
          if (!result.error && result.data) {
            atividadesComPresenca[index].presenca = result.data
          }
        })
      }

      // Verificar conflitos de horário
      const conflitos = detectarConflitosHorario(atividadesComPresenca)
      
      const result: StudentData = {
        aluno: {
          id: alunoData.id,
          nome: alunoData.nome,
          matricula: alunoData.matricula,
          curso: alunoData.curso || 'Não informado'
        },
        atividades: atividadesComPresenca
      }

      setStudentData(result)
      
      // Se há conflitos, mostrar modal de seleção
      if (conflitos.length > 0) {
        setConflictActivities(conflitos)
        setShowConflictModal(true)
      }
      
      // Gerar QR codes para todas as atividades
      if (atividadesComPresenca.length > 0) {
        generateQRCodes(result.aluno.matricula, atividadesComPresenca)
      }

      console.log(`🎯 Busca concluída: ${atividadesComPresenca.length} atividades encontradas`)
      
    } catch (err) {
      setError('Erro ao buscar dados do aluno')
      console.error('Erro na busca:', err)
    } finally {
      setLoading(false)
    }
  }

  const generateQRCodes = async (matricula: string, atividades: any[]) => {
    const codes: { [key: string]: string } = {}
    
    for (const atividade of atividades) {
      try {
        const qrCode = await QRCodeService.generateStudentQR(matricula, atividade.id)
        if (qrCode) {
          codes[atividade.id] = qrCode
        }
      } catch (error) {
        console.error(`Erro ao gerar QR para atividade ${atividade.id}:`, error)
      }
    }
    
    setQrCodes(codes)
  }

  const handleDownloadQR = (activityId: string, activityName: string) => {
    const qrCode = qrCodes[activityId]
    if (qrCode && studentData) {
      const filename = `qr-${studentData.aluno.matricula}-${activityName.replace(/[^a-zA-Z0-9]/g, '-')}.png`
      QRCodeService.downloadQRCode(qrCode, filename)
    }
  }

  const handlePrintQR = (activityId: string, activityName: string) => {
    const qrCode = qrCodes[activityId]
    if (qrCode && studentData) {
      QRCodeService.printQRCode(qrCode, studentData.aluno.nome, activityName)
    }
  }

  const handlePrintAllQRs = async () => {
    if (!studentData) return

    try {
      const htmlContent = await QRCodeService.generateMultipleQRPage(
        studentData.aluno,
        studentData.atividades
      )

      const printWindow = window.open('', '', 'width=800,height=600')
      if (printWindow) {
        printWindow.document.write(htmlContent)
        printWindow.document.close()
        printWindow.focus()
        printWindow.print()
        printWindow.close()
      }
    } catch (error) {
      console.error('Erro ao imprimir QR codes:', error)
      alert('Erro ao gerar página de impressão')
    }
  }

  const handleWaitlistSubmit = async () => {
    if (!waitlistData.nome.trim() || !waitlistData.email.trim()) {
      setError('Nome e email são obrigatórios')
      return
    }

    try {
      const { error } = await supabase
        .from('lista_espera')
        .insert({
          matricula: waitlistData.matricula,
          nome: waitlistData.nome,
          email: waitlistData.email,
          curso: waitlistData.curso,
          status: 'pendente'
        })

      if (error) throw error

      alert('Cadastro na lista de espera realizado com sucesso!')
      setShowWaitlistForm(false)
      setWaitlistData({ nome: '', email: '', curso: '' })
      setError('')
    } catch (error) {
      console.error('Erro ao cadastrar na lista de espera:', error)
      setError('Erro ao cadastrar na lista de espera')
    }
  }

  const detectarConflitosHorario = (atividades: any[]) => {
    const conflitos = []
    
    for (let i = 0; i < atividades.length; i++) {
      for (let j = i + 1; j < atividades.length; j++) {
        const atividade1 = atividades[i]
        const atividade2 = atividades[j]
        
        // Verificar se são do mesmo dia e turno
        if (atividade1.dia === atividade2.dia && atividade1.turno === atividade2.turno) {
          // Verificar se os horários se sobrepõem
          const inicio1 = new Date(`2000-01-01T${atividade1.horario_inicio}`)
          const fim1 = new Date(`2000-01-01T${atividade1.horario_fim}`)
          const inicio2 = new Date(`2000-01-01T${atividade2.horario_inicio}`)
          const fim2 = new Date(`2000-01-01T${atividade2.horario_fim}`)
          
          // Verificar sobreposição
          if ((inicio1 < fim2 && fim1 > inicio2)) {
            conflitos.push([atividade1, atividade2])
          }
        }
      }
    }
    
    return conflitos
  }

  const handleConflictResolution = (selectedAtividade: any) => {
    // Filtrar apenas a atividade selecionada e outras sem conflito
    const atividadesSemConflito = studentData?.atividades.filter(atividade => {
      // Se é a atividade selecionada, incluir
      if (atividade.id === selectedAtividade.id) return true
      
      // Se não tem conflito com a selecionada, incluir
      const conflitos = detectarConflitosHorario([atividade, selectedAtividade])
      return conflitos.length === 0
    }) || []

    const result: StudentData = {
      aluno: studentData!.aluno,
      atividades: atividadesSemConflito
    }

    setStudentData(result)
    setShowConflictModal(false)
    setConflictActivities([])
    
    // Gerar QR codes para as atividades selecionadas
    if (atividadesSemConflito.length > 0) {
      generateQRCodes(result.aluno.matricula, atividadesSemConflito)
    }
  }

  const clearSearch = () => {
    setMatricula('')
    setStudentData(null)
    setError('')
    setQrCodes({})
    setSelectedActivity(null)
    setShowWaitlistForm(false)
    setWaitlistData({ nome: '', email: '', curso: '' })
    setConflictActivities([])
    setShowConflictModal(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-400 via-orange-500 to-blue-600 flex items-center justify-center p-4">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-20 h-20 bg-yellow-300 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute top-32 right-20 w-16 h-16 bg-pink-300 rounded-full opacity-20 animate-pulse delay-1000"></div>
        <div className="absolute bottom-20 left-20 w-24 h-24 bg-purple-300 rounded-full opacity-20 animate-pulse delay-2000"></div>
        <div className="absolute bottom-32 right-10 w-12 h-12 bg-yellow-400 rounded-full opacity-30 animate-pulse delay-500"></div>
      </div>

      <div className="max-w-6xl w-full relative z-10">
        {/* Cabeçalho */}
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" className="text-white hover:bg-white/20 mb-6 backdrop-blur-sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          
          <div className="text-center text-white mb-8">
            <div className="flex items-center justify-center mb-4">
              <GraduationCap className="h-12 w-12 mr-3 text-yellow-300" />
              <h1 className="text-5xl font-bold">Olá, estudante!</h1>
            </div>
            <p className="text-xl text-white/90 mb-2">PARTICIPE DA SEMANA ACADÊMICA DOS CURSOS DE TI</p>
            <p className="text-lg text-white/80">Convivências e Tecnologias</p>
            <div className="flex items-center justify-center mt-4">
              <Calendar className="h-5 w-5 mr-2 text-yellow-300" />
              <span className="text-2xl font-bold">22 E 23 / SETEMBRO</span>
            </div>
            <p className="text-white/80">Campus Taguatinga</p>
          </div>
        </div>

        {/* Busca */}
        <Card className="mb-8 backdrop-blur-sm bg-white/95 shadow-2xl border-0">
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center mb-2">
              <User className="h-6 w-6 mr-2 text-blue-600" />
              <CardTitle className="text-2xl text-blue-600">Consulta de Atividades</CardTitle>
            </div>
            <CardDescription className="text-lg">
              Digite sua matrícula para ver suas atividades inscritas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value.toUpperCase())}
                  placeholder="UC12345678"
                  maxLength={10}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="text-lg py-3"
                />
              </div>
              <Button 
                onClick={handleSearch}
                disabled={loading}
                className="bg-gradient-to-r from-orange-500 to-blue-600 hover:from-orange-600 hover:to-blue-700 text-white px-8 py-3 text-lg"
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                    Buscando...
                  </div>
                ) : (
                  <>
                    <Search className="h-5 w-5 mr-2" />
                    Buscar
                  </>
                )}
              </Button>
              
              {loading && searchProgress.total > 0 && (
                <div className="mt-4 w-full">
                  <div className="flex justify-between text-sm text-white/80 mb-2">
                    <span>Processando arquivos CSV...</span>
                    <span>{searchProgress.current} / {searchProgress.total}</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-2">
                    <div 
                      className="bg-white h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${(searchProgress.current / searchProgress.total) * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>
              )}
              {(studentData || error || showWaitlistForm) && (
                <Button variant="outline" onClick={clearSearch} className="px-6 py-3">
                  Limpar
                </Button>
              )}
            </div>
            
            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center">
                  <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                  <p className="text-red-700">{error}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Formulário de Lista de Espera */}
        {showWaitlistForm && (
          <Card className="mb-8 backdrop-blur-sm bg-white/95 shadow-2xl border-0">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Users className="h-6 w-6 mr-2 text-orange-600" />
                <CardTitle className="text-2xl text-orange-600">Cadastro na Lista de Espera</CardTitle>
              </div>
              <CardDescription className="text-lg">
                Sua matrícula não foi encontrada. Preencha os dados para entrar na lista de espera.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Matrícula</label>
                  <Input
                    value={waitlistData.matricula}
                    disabled
                    className="bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo *</label>
                  <Input
                    value={waitlistData.nome}
                    onChange={(e) => setWaitlistData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Seu nome completo"
                    className="text-lg py-3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <Input
                    type="email"
                    value={waitlistData.email}
                    onChange={(e) => setWaitlistData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="seu@email.com"
                    className="text-lg py-3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                  <Input
                    value={waitlistData.curso}
                    onChange={(e) => setWaitlistData(prev => ({ ...prev, curso: e.target.value }))}
                    placeholder="Seu curso (opcional)"
                    className="text-lg py-3"
                  />
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleWaitlistSubmit}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-blue-600 hover:from-orange-600 hover:to-blue-700 text-white py-3 text-lg"
                >
                  <Users className="h-5 w-5 mr-2" />
                  Entrar na Lista de Espera
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowWaitlistForm(false)}
                  className="px-6 py-3"
                >
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dados do Aluno */}
        {studentData && (
          <>
            <Card className="mb-8 backdrop-blur-sm bg-white/95 shadow-2xl border-0">
              <CardHeader className="text-center">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-blue-600 rounded-full flex items-center justify-center mr-4">
                    <User className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-3xl text-blue-600 mb-2">{studentData.aluno.nome}</CardTitle>
                    <p className="text-xl text-gray-600">{studentData.aluno.matricula}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-center">
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                    <Calendar className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Atividades</p>
                    <p className="font-semibold text-lg">{studentData.atividades.length} inscrições</p>
                  </div>
                  <div className="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                    <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Presenças</p>
                    <p className="font-semibold text-lg">
                      {studentData.atividades.filter(a => a.presenca).length} confirmadas
                    </p>
                  </div>
                </div>
                
                {studentData.atividades.length > 0 && (
                  <div className="mt-6 flex justify-center">
                    <Button 
                      onClick={handlePrintAllQRs} 
                      variant="outline"
                      className="bg-gradient-to-r from-orange-500 to-blue-600 hover:from-orange-600 hover:to-blue-700 text-white border-0 px-8 py-3 text-lg"
                    >
                      <Printer className="h-5 w-5 mr-2" />
                      Imprimir Todos QR Codes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Atividades */}
            {studentData.atividades.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {studentData.atividades.map((atividade) => {
                  const status = isActivityLive(atividade)
                  const statusColor = getStatusColor(status)
                  const qrCode = qrCodes[atividade.id]

                  return (
                    <Card key={atividade.id} className="backdrop-blur-sm bg-white/95 shadow-xl border-0 hover:shadow-2xl transition-all duration-300 hover:scale-105">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              status === 'ao_vivo' ? 'bg-orange-100 text-orange-800' :
                              status === 'finalizada' ? 'bg-green-100 text-green-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {status === 'ao_vivo' ? 'Ao Vivo' : 
                               status === 'finalizada' ? 'Finalizada' : 'Em Breve'}
                            </span>
                            {atividade.presenca && (
                              <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                ✓ Presente
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <CardTitle className="text-xl text-blue-600 mb-3 line-clamp-2">
                          {atividade.nome}
                        </CardTitle>
                        
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 text-orange-500" />
                            {getDayLabel(atividade.dia)} • {getTurnoLabel(atividade.turno)}
                          </div>
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-2 text-blue-500" />
                            {formatTime(atividade.horario_inicio)} - {formatTime(atividade.horario_fim)}
                          </div>
                          <div className="flex items-center">
                            <MapPin className="h-4 w-4 mr-2 text-green-500" />
                            {atividade.sala}
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent>
                        {/* QR Code */}
                        {qrCode ? (
                          <div className="text-center mb-4">
                            <div className="bg-white p-4 rounded-lg shadow-inner inline-block">
                              <img 
                                src={qrCode} 
                                alt="QR Code" 
                                className="mx-auto"
                                style={{ maxWidth: '120px', height: 'auto' }}
                              />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                              Apresente este QR Code para registrar presença
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center h-32 bg-gray-50 rounded-lg mb-4">
                            <div className="text-center text-gray-500">
                              <QrCode className="h-8 w-8 mx-auto mb-2" />
                              <p className="text-sm">Gerando QR Code...</p>
                            </div>
                          </div>
                        )}

                        {/* Status da presença */}
                        {atividade.presenca ? (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                            <div className="flex items-center">
                              <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                              <div>
                                <p className="text-sm font-medium text-green-800">
                                  Presença confirmada
                                </p>
                                <p className="text-xs text-green-600">
                                  {new Date(atividade.presenca.data_presenca).toLocaleString('pt-BR')}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                            <div className="flex items-center">
                              <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
                              <p className="text-sm text-yellow-800">
                                Presença não registrada
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Ações */}
                        {qrCode && (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadQR(atividade.id, atividade.nome)}
                              className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white border-0"
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Baixar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handlePrintQR(atividade.id, atividade.nome)}
                              className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white border-0"
                            >
                              <Printer className="h-4 w-4 mr-1" />
                              Imprimir
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card className="mb-8 backdrop-blur-sm bg-white/95 shadow-2xl border-0">
                <CardContent className="text-center py-12">
                  <div className="w-24 h-24 bg-gradient-to-r from-orange-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Users className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">
                    Nenhuma atividade encontrada
                  </h3>
                  <p className="text-lg text-gray-600 mb-8">
                    Você não está inscrito em nenhuma atividade da Semana da TI.
                  </p>
                  <Button 
                    onClick={() => setShowWaitlistForm(true)}
                    className="bg-gradient-to-r from-orange-500 to-blue-600 hover:from-orange-600 hover:to-blue-700 text-white px-8 py-3 text-lg"
                  >
                    <Users className="h-5 w-5 mr-2" />
                    Entrar na Lista de Espera
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* Instruções */}
        <Card className="backdrop-blur-sm bg-white/95 shadow-2xl border-0">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-blue-600 flex items-center justify-center">
              <Sparkles className="h-6 w-6 mr-2 text-yellow-500" />
              Como usar o sistema
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl">
                <div className="flex items-center mb-4">
                  <Smartphone className="h-8 w-8 text-orange-600 mr-3" />
                  <h4 className="text-xl font-bold text-orange-600">📱 QR Code</h4>
                </div>
                <ul className="text-gray-700 space-y-2">
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Cada atividade tem seu QR Code único
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Apresente o código no momento da atividade
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Mantenha o código visível e sem dobras
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Baixe ou imprima para facilitar o acesso
                  </li>
                </ul>
              </div>
              
              <div className="p-6 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl">
                <div className="flex items-center mb-4">
                  <Clock className="h-8 w-8 text-blue-600 mr-3" />
                  <h4 className="text-xl font-bold text-blue-600">⏰ Presença</h4>
                </div>
                <ul className="text-gray-700 space-y-2">
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    A presença pode ser registrada 30min antes
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Procure um voluntário se tiver problemas
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Tenha sua matrícula em mãos como backup
                  </li>
                  <li className="flex items-start">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                    Confira sua presença depois do registro
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Modal de Conflito de Horário */}
        {showConflictModal && conflictActivities.length > 0 && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-orange-600 flex items-center">
                      <AlertCircle className="h-6 w-6 mr-2" />
                      Múltiplas Atividades Encontradas
                    </h3>
                    <p className="text-gray-600 mt-2">
                      Você está inscrito em {studentData?.atividades.length} atividades. 
                      Algumas acontecem no mesmo horário. Escolha quais deseja manter:
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowConflictModal(false)}
                  >
                    ✕
                  </Button>
                </div>
              </div>
              
              <div className="p-6">
                {/* Mostrar todas as atividades com opção de seleção */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {studentData?.atividades.map((atividade) => {
                    const temConflito = conflictActivities.some(conflito => 
                      conflito.some((c: any) => c.id === atividade.id)
                    )
                    
                    return (
                      <Card 
                        key={atividade.id} 
                        className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                          temConflito 
                            ? 'border-red-300 bg-red-50 hover:bg-red-100' 
                            : 'border-green-300 bg-green-50 hover:bg-green-100'
                        }`}
                        onClick={() => handleConflictResolution(atividade)}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              temConflito 
                                ? 'bg-red-200 text-red-800' 
                                : 'bg-green-200 text-green-800'
                            }`}>
                              {temConflito ? '⚠️ Conflito' : '✅ Disponível'}
                            </span>
                            {atividade.presenca && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-200 text-blue-800">
                                ✓ Presente
                              </span>
                            )}
                          </div>
                          
                          <CardTitle className="text-lg text-blue-600 line-clamp-2">
                            {atividade.nome}
                          </CardTitle>
                          
                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-2 text-orange-500" />
                              {getDayLabel(atividade.dia)} • {getTurnoLabel(atividade.turno)}
                            </div>
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-2 text-blue-500" />
                              {formatTime(atividade.horario_inicio)} - {formatTime(atividade.horario_fim)}
                            </div>
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-2 text-green-500" />
                              {atividade.sala}
                            </div>
                          </div>
                        </CardHeader>
                        
                        <CardContent>
                          <Button 
                            className={`w-full ${
                              temConflito
                                ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700'
                                : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700'
                            } text-white`}
                          >
                            {temConflito ? 'Selecionar esta' : 'Manter esta'}
                          </Button>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
                
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start">
                    <AlertCircle className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-blue-800 font-medium">
                        Como funciona:
                      </p>
                      <ul className="text-sm text-blue-700 mt-1 space-y-1">
                        <li>• <strong>Verde:</strong> Atividades sem conflito de horário</li>
                        <li>• <strong>Vermelho:</strong> Atividades com conflito - escolha uma</li>
                        <li>• Clique em uma atividade para selecioná-la</li>
                        <li>• Você pode manter múltiplas atividades se não houver conflito</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between p-6 border-t bg-gray-50">
                <Button
                  variant="outline"
                  onClick={() => setShowConflictModal(false)}
                >
                  Manter todas (com conflitos)
                </Button>
                <div className="text-sm text-gray-600 flex items-center">
                  <span>Total: {studentData?.atividades.length} atividades encontradas</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}