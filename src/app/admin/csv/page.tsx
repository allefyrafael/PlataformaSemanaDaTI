'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Upload, 
  Download, 
  FileText, 
  Users,
  AlertCircle,
  CheckCircle,
  Loader2
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { CSVService } from '@/lib/csv'
import { Atividade } from '@/types/database'

export default function CSVPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [selectedAtividade, setSelectedAtividade] = useState<string>('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<{
    type: 'success' | 'error' | 'warning'
    message: string
    details?: any
  } | null>(null)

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
      setUploadResult(null)
    }
  }

  const handleUploadCSV = async () => {
    if (!uploadFile || !selectedAtividade) {
      setUploadResult({
        type: 'error',
        message: 'Selecione uma atividade e um arquivo CSV'
      })
      return
    }

    setUploading(true)
    setUploadResult(null)

    try {
      // Ler conteúdo do arquivo
      const fileContent = await uploadFile.text()
      
      // Validar formato
      const validation = CSVService.validateCSVFormat(fileContent)
      if (!validation.valid) {
        setUploadResult({
          type: 'error',
          message: validation.error || 'Formato de CSV inválido'
        })
        return
      }

      // Parse do CSV
      const parseResult = CSVService.parseStudentsCSV(fileContent)
      if (!parseResult.success) {
        setUploadResult({
          type: 'error',
          message: parseResult.error || 'Erro ao processar CSV'
        })
        return
      }

      if (!parseResult.data || parseResult.data.length === 0) {
        setUploadResult({
          type: 'warning',
          message: 'Nenhum estudante válido encontrado no CSV'
        })
        return
      }

      // Upload do arquivo para o storage
      const uploadFileResult = await CSVService.uploadCSVFile(selectedAtividade, uploadFile)
      if (!uploadFileResult.success) {
        setUploadResult({
          type: 'error',
          message: uploadFileResult.error || 'Erro ao fazer upload do arquivo'
        })
        return
      }

      // Importar inscrições
      const importResult = await CSVService.importActivityEnrollments(
        selectedAtividade, 
        parseResult.data
      )

      if (!importResult.success) {
        setUploadResult({
          type: 'error',
          message: importResult.error || 'Erro ao importar inscrições'
        })
        return
      }

      setUploadResult({
        type: 'success',
        message: 'CSV importado com sucesso!',
        details: {
          processed: importResult.processed,
          duplicates: importResult.duplicates,
          total: parseResult.data.length
        }
      })

      // Limpar formulário
      setUploadFile(null)
      setSelectedAtividade('')
      const fileInput = document.getElementById('csv-file') as HTMLInputElement
      if (fileInput) fileInput.value = ''

    } catch (error) {
      console.error('Erro no upload:', error)
      setUploadResult({
        type: 'error',
        message: 'Erro inesperado ao processar arquivo'
      })
    } finally {
      setUploading(false)
    }
  }

  const handleExportStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('alunos')
        .select('*')
        .order('nome')

      if (error) throw error

      const csvContent = CSVService.exportStudentsToCSV(data || [])
      CSVService.downloadCSV(csvContent, `estudantes-${new Date().toISOString().split('T')[0]}.csv`)
    } catch (error) {
      console.error('Erro ao exportar estudantes:', error)
      alert('Erro ao exportar estudantes')
    }
  }

  const handleExportEnrollments = async () => {
    if (!selectedAtividade) {
      alert('Selecione uma atividade para exportar')
      return
    }

    try {
      const { data, error } = await supabase
        .from('inscricoes')
        .select(`
          *,
          alunos(matricula, nome),
          atividades(nome, sala, horario_inicio, horario_fim)
        `)
        .eq('atividade_id', selectedAtividade)

      if (error) throw error

      // Adicionar informação de presença
      const enrollmentsWithPresence = await Promise.all(
        (data || []).map(async (enrollment) => {
          const { data: presenca } = await supabase
            .from('presencas')
            .select('id')
            .eq('aluno_id', enrollment.aluno_id)
            .eq('atividade_id', enrollment.atividade_id)
            .single()

          return {
            ...enrollment,
            presente: !!presenca
          }
        })
      )

      const atividade = atividades.find(a => a.id === selectedAtividade)
      const atividadeNome = atividade?.nome.replace(/[^a-zA-Z0-9]/g, '-') || 'atividade'
      
      const csvContent = CSVService.exportEnrollmentsToCSV(enrollmentsWithPresence)
      CSVService.downloadCSV(
        csvContent, 
        `inscricoes-${atividadeNome}-${new Date().toISOString().split('T')[0]}.csv`
      )
    } catch (error) {
      console.error('Erro ao exportar inscrições:', error)
      alert('Erro ao exportar inscrições')
    }
  }

  const handleExportPresences = async () => {
    try {
      const { data, error } = await supabase
        .from('presencas')
        .select(`
          *,
          alunos(matricula, nome),
          atividades(nome, sala, horario_inicio, horario_fim),
          usuarios(nome)
        `)
        .order('data_presenca', { ascending: false })

      if (error) throw error

      const csvContent = CSVService.exportPresencesToCSV(data || [])
      CSVService.downloadCSV(csvContent, `presencas-${new Date().toISOString().split('T')[0]}.csv`)
    } catch (error) {
      console.error('Erro ao exportar presenças:', error)
      alert('Erro ao exportar presenças')
    }
  }

  if (loading) {
    return (
      <AdminLayout currentPage="csv">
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
    <AdminLayout currentPage="csv">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Import/Export CSV</h2>
          <p className="text-gray-600">Gerencie as listas de inscrições das atividades</p>
        </div>

        {/* Importação */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="h-5 w-5 mr-2 text-ti-blue" />
              Importar Lista de Inscrições
            </CardTitle>
            <CardDescription>
              Importe um arquivo CSV com as inscrições de uma atividade específica
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Seleção de atividade */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Atividade de Destino</label>
              <select
                value={selectedAtividade}
                onChange={(e) => setSelectedAtividade(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Selecione uma atividade...</option>
                {atividades.map((atividade) => (
                  <option key={atividade.id} value={atividade.id}>
                    {atividade.nome} - Dia {atividade.dia} ({atividade.turno}) - {atividade.sala}
                  </option>
                ))}
              </select>
            </div>

            {/* Upload de arquivo */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Arquivo CSV</label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                disabled={uploading}
              />
              <p className="text-xs text-gray-500">
                Formato esperado: CSV com separador ';', RA na coluna 8, Nome na coluna 24
              </p>
            </div>

            {/* Resultado do upload */}
            {uploadResult && (
              <div className={`p-4 rounded-lg border ${
                uploadResult.type === 'success' ? 'bg-green-50 border-green-200' :
                uploadResult.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start">
                  {uploadResult.type === 'success' && <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 mr-3" />}
                  {uploadResult.type === 'warning' && <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />}
                  {uploadResult.type === 'error' && <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-3" />}
                  <div>
                    <p className={`font-medium ${
                      uploadResult.type === 'success' ? 'text-green-800' :
                      uploadResult.type === 'warning' ? 'text-yellow-800' :
                      'text-red-800'
                    }`}>
                      {uploadResult.message}
                    </p>
                    {uploadResult.details && (
                      <div className="mt-2 text-sm text-gray-700">
                        <p>• Processados: {uploadResult.details.processed}</p>
                        <p>• Duplicatas ignoradas: {uploadResult.details.duplicates}</p>
                        <p>• Total no arquivo: {uploadResult.details.total}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Button 
              onClick={handleUploadCSV}
              disabled={!uploadFile || !selectedAtividade || uploading}
              className="w-full"
            >
              {uploading ? (
                <div className="flex items-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </div>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Importar CSV
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Exportação */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Download className="h-5 w-5 mr-2 text-ti-orange" />
              Exportar Dados
            </CardTitle>
            <CardDescription>
              Exporte dados do sistema em formato CSV
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Exportar estudantes */}
              <div className="space-y-3">
                <div className="flex items-center">
                  <Users className="h-5 w-5 mr-2 text-ti-blue" />
                  <h4 className="font-medium">Todos os Estudantes</h4>
                </div>
                <p className="text-sm text-gray-600">
                  Lista completa de estudantes cadastrados no sistema
                </p>
                <Button 
                  variant="outline" 
                  onClick={handleExportStudents}
                  className="w-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Estudantes
                </Button>
              </div>

              {/* Exportar inscrições */}
              <div className="space-y-3">
                <div className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-ti-orange" />
                  <h4 className="font-medium">Inscrições por Atividade</h4>
                </div>
                <p className="text-sm text-gray-600">
                  Lista de inscritos em uma atividade específica
                </p>
                <Button 
                  variant="outline" 
                  onClick={handleExportEnrollments}
                  disabled={!selectedAtividade}
                  className="w-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Inscrições
                </Button>
              </div>

              {/* Exportar presenças */}
              <div className="space-y-3">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-ti-success" />
                  <h4 className="font-medium">Todas as Presenças</h4>
                </div>
                <p className="text-sm text-gray-600">
                  Relatório completo de presenças registradas
                </p>
                <Button 
                  variant="outline" 
                  onClick={handleExportPresences}
                  className="w-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Presenças
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instruções */}
        <Card>
          <CardHeader>
            <CardTitle>Instruções de Uso</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium text-ti-blue mb-2">📥 Importação de CSV</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Use o formato CSV com separador ';' (ponto e vírgula)</li>
                <li>• A matrícula (RA) deve estar na coluna 8</li>
                <li>• O nome do aluno deve estar na coluna 24</li>
                <li>• O arquivo deve ter pelo menos 25 colunas</li>
                <li>• Estudantes duplicados serão ignorados automaticamente</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-ti-orange mb-2">📤 Exportação de Dados</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Os arquivos são gerados no formato CSV padrão</li>
                <li>• Use os dados exportados para análises externas</li>
                <li>• As datas seguem o formato brasileiro (DD/MM/AAAA)</li>
                <li>• Para inscrições, selecione uma atividade antes de exportar</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
