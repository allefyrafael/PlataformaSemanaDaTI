'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import QRScanner from '@/components/QRScanner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  QrCode,
  UserCheck,
  AlertCircle,
  CheckCircle,
  XCircle,
  Search,
  Camera,
  CameraOff,
  History,
  User
} from 'lucide-react'
import { AttendanceService, AttendanceResult } from '@/lib/attendance'
import { supabase } from '@/lib/supabase'
import { validateMatricula } from '@/lib/utils'

export default function ScannerPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [scannerActive, setScannerActive] = useState(false)
  const [manualMatricula, setManualMatricula] = useState('')
  const [selectedAtividade, setSelectedAtividade] = useState('')
  const [atividades, setAtividades] = useState<any[]>([])
  const [attendanceResult, setAttendanceResult] = useState<AttendanceResult | null>(null)
  const [recentAttendances, setRecentAttendances] = useState<any[]>([])
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadAtividades()
      loadRecentAttendances()
    }
  }, [user])

  const loadAtividades = async () => {
    try {
      const { data, error } = await supabase
        .from('atividades')
        .select('*')
        .eq('ativo', true)
        .order('dia')
        .order('turno')
        .order('horario_inicio')

      if (error) throw error
      setAtividades(data || [])
    } catch (error) {
      console.error('Erro ao carregar atividades:', error)
    }
  }

  const loadRecentAttendances = async () => {
    try {
      const { data, error } = await supabase
        .from('presencas')
        .select(`
          id,
          data_presenca,
          alunos(nome, matricula),
          atividades(nome, sala)
        `)
        .order('data_presenca', { ascending: false })
        .limit(10)

      if (error) throw error
      setRecentAttendances(data || [])
    } catch (error) {
      console.error('Erro ao carregar presenças recentes:', error)
    }
  }

  const handleQRScan = async (qrData: string) => {
    setProcessing(true)
    setAttendanceResult(null)

    try {
      const result = await AttendanceService.registerAttendanceByQR(qrData, user?.id)
      setAttendanceResult(result)
      
      if (result.success) {
        loadRecentAttendances()
      }
    } catch (error) {
      setAttendanceResult({
        success: false,
        message: 'Erro ao processar QR Code',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleManualAttendance = async () => {
    if (!manualMatricula || !selectedAtividade) {
      setAttendanceResult({
        success: false,
        message: 'Preencha a matrícula e selecione uma atividade',
        error: 'Campos obrigatórios não preenchidos'
      })
      return
    }

    if (!validateMatricula(manualMatricula)) {
      setAttendanceResult({
        success: false,
        message: 'Formato de matrícula inválido',
        error: 'Use o formato UC seguido de 8 dígitos (ex: UC12345678)'
      })
      return
    }

    setProcessing(true)
    setAttendanceResult(null)

    try {
      const result = await AttendanceService.registerAttendanceByMatricula(
        manualMatricula,
        selectedAtividade,
        user?.id
      )
      setAttendanceResult(result)
      
      if (result.success) {
        setManualMatricula('')
        loadRecentAttendances()
      }
    } catch (error) {
      setAttendanceResult({
        success: false,
        message: 'Erro ao registrar presença',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      })
    } finally {
      setProcessing(false)
    }
  }

  const toggleScanner = () => {
    setScannerActive(!scannerActive)
    setAttendanceResult(null)
  }

  const clearResult = () => {
    setAttendanceResult(null)
  }

  if (loading) {
    return (
      <AdminLayout currentPage="scanner">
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
    <AdminLayout currentPage="scanner">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Scanner de Presença</h2>
          <p className="text-gray-600">Registre presenças via QR Code ou entrada manual</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Scanner QR */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <QrCode className="h-5 w-5 mr-2 text-ti-orange" />
                Scanner QR Code
              </CardTitle>
              <CardDescription>
                Escaneie o QR Code do estudante para registrar presença automaticamente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <QRScanner
                  onScanSuccess={handleQRScan}
                  onScanError={(error) => console.error('Erro no scanner:', error)}
                  isActive={scannerActive}
                />
              </div>
              
              <Button 
                onClick={toggleScanner}
                className="w-full"
                variant={scannerActive ? "outline" : "default"}
              >
                {scannerActive ? (
                  <>
                    <CameraOff className="h-4 w-4 mr-2" />
                    Parar Scanner
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4 mr-2" />
                    Iniciar Scanner
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Entrada Manual */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2 text-ti-blue" />
                Registro Manual
              </CardTitle>
              <CardDescription>
                Digite a matrícula manualmente para registrar presença
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Matrícula do Aluno</label>
                <Input
                  value={manualMatricula}
                  onChange={(e) => setManualMatricula(e.target.value.toUpperCase())}
                  placeholder="UC12345678"
                  maxLength={10}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Atividade</label>
                <select
                  value={selectedAtividade}
                  onChange={(e) => setSelectedAtividade(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Selecione uma atividade...</option>
                  {atividades.map((atividade) => (
                    <option key={atividade.id} value={atividade.id}>
                      {atividade.nome} - {atividade.sala} (Dia {atividade.dia}, {atividade.turno})
                    </option>
                  ))}
                </select>
              </div>

              <Button 
                onClick={handleManualAttendance}
                disabled={!manualMatricula || !selectedAtividade || processing}
                className="w-full"
              >
                {processing ? (
                  <div className="flex items-center">
                    <div className="loading-spinner mr-2 w-4 h-4 border-2"></div>
                    Processando...
                  </div>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4 mr-2" />
                    Registrar Presença
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Resultado */}
        {attendanceResult && (
          <Card className={`border-l-4 ${
            attendanceResult.success 
              ? 'border-l-ti-success bg-green-50' 
              : 'border-l-red-500 bg-red-50'
          }`}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  {attendanceResult.success ? (
                    <CheckCircle className="h-6 w-6 text-ti-success mt-0.5" />
                  ) : (
                    <XCircle className="h-6 w-6 text-red-500 mt-0.5" />
                  )}
                  <div>
                    <h3 className={`font-medium ${
                      attendanceResult.success ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {attendanceResult.message}
                    </h3>
                    
                    {attendanceResult.data && (
                      <div className="mt-2 space-y-1 text-sm text-gray-700">
                        <p><strong>Aluno:</strong> {attendanceResult.data.aluno.nome}</p>
                        <p><strong>Matrícula:</strong> {attendanceResult.data.aluno.matricula}</p>
                        <p><strong>Atividade:</strong> {attendanceResult.data.atividade.nome}</p>
                        <p><strong>Sala:</strong> {attendanceResult.data.atividade.sala}</p>
                        <p><strong>Horário:</strong> {attendanceResult.data.atividade.horario_inicio} - {attendanceResult.data.atividade.horario_fim}</p>
                      </div>
                    )}
                    
                    {attendanceResult.error && (
                      <p className="mt-2 text-sm text-red-700">
                        <strong>Erro:</strong> {attendanceResult.error}
                      </p>
                    )}
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearResult}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Presenças Recentes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <History className="h-5 w-5 mr-2 text-ti-blue" />
              Presenças Recentes
            </CardTitle>
            <CardDescription>
              Últimas 10 presenças registradas no sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentAttendances.length > 0 ? (
              <div className="space-y-3">
                {recentAttendances.map((attendance, index) => (
                  <div 
                    key={attendance.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-ti-success rounded-full"></div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {attendance.alunos?.nome}
                        </p>
                        <p className="text-sm text-gray-600">
                          {attendance.alunos?.matricula} • {attendance.atividades?.nome}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {new Date(attendance.data_presenca).toLocaleString('pt-BR')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {attendance.atividades?.sala}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <UserCheck className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>Nenhuma presença registrada ainda</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Instruções */}
        <Card>
          <CardHeader>
            <CardTitle>Como Usar o Scanner</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-ti-orange mb-2">📱 Scanner QR Code</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Clique em "Iniciar Scanner" para ativar a câmera</li>
                  <li>• Aponte para o QR Code do estudante</li>
                  <li>• A presença será registrada automaticamente</li>
                  <li>• Funciona com qualquer atividade que o aluno esteja inscrito</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-ti-blue mb-2">⌨️ Registro Manual</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Digite a matrícula no formato UC12345678</li>
                  <li>• Selecione a atividade específica</li>
                  <li>• Clique em "Registrar Presença"</li>
                  <li>• Ideal para quando o QR Code não funciona</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
