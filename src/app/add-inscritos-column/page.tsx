'use client'

import { useState } from 'react'
import { supabaseAdmin } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, Database, Wrench, Users } from 'lucide-react'

export default function AddInscritosColumnPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const checkCurrentStructure = async () => {
    setLoading(true)
    setResult(null)
    
    try {
      console.log('🔍 Verificando estrutura atual...')

      const { data: atividades, error } = await supabaseAdmin
        .from('atividades')
        .select('*')
        .limit(1)

      if (error) {
        setResult({
          success: false,
          error: `Erro ao acessar tabela: ${error.message}`
        })
        return
      }

      const sampleData = atividades?.[0] || {}
      const hasInscritos = 'inscritos' in sampleData
      const availableColumns = Object.keys(sampleData)

      setResult({
        success: true,
        message: 'Estrutura verificada',
        hasInscritos,
        availableColumns,
        sampleData
      })

    } catch (error: any) {
      setResult({
        success: false,
        error: error.message
      })
    } finally {
      setLoading(false)
    }
  }

  const testInscritosColumn = async () => {
    setLoading(true)
    setResult(null)
    
    try {
      console.log('🧪 Testando coluna inscritos...')

      // Tentar buscar uma atividade com inscritos
      const { data, error } = await supabaseAdmin
        .from('atividades')
        .select('id, nome, inscritos')
        .limit(1)

      if (error) {
        setResult({
          success: false,
          error: `Erro ao testar coluna inscritos: ${error.message}`
        })
        return
      }

      setResult({
        success: true,
        message: 'Coluna inscritos está funcionando!',
        testData: data
      })

    } catch (error: any) {
      setResult({
        success: false,
        error: error.message
      })
    } finally {
      setLoading(false)
    }
  }

  const testUpdateInscritos = async () => {
    setLoading(true)
    setResult(null)
    
    try {
      console.log('🧪 Testando atualização de inscritos...')

      // Buscar uma atividade para testar
      const { data: atividades, error: fetchError } = await supabaseAdmin
        .from('atividades')
        .select('id, nome')
        .limit(1)

      if (fetchError || !atividades?.length) {
        setResult({
          success: false,
          error: 'Nenhuma atividade encontrada para testar'
        })
        return
      }

      const atividade = atividades[0]

      // Tentar atualizar inscritos
      const { data: updateData, error: updateError } = await supabaseAdmin
        .from('atividades')
        .update({ inscritos: 999 })
        .eq('id', atividade.id)
        .select()

      if (updateError) {
        setResult({
          success: false,
          error: `Erro ao atualizar inscritos: ${updateError.message}`
        })
        return
      }

      // Reverter a mudança
      await supabaseAdmin
        .from('atividades')
        .update({ inscritos: 0 })
        .eq('id', atividade.id)

      setResult({
        success: true,
        message: 'Atualização de inscritos funcionando!',
        testData: updateData
      })

    } catch (error: any) {
      setResult({
        success: false,
        error: error.message
      })
    } finally {
      setLoading(false)
    }
  }

  const showManualInstructions = () => {
    setResult({
      success: true,
      message: 'Instruções para adicionar coluna manualmente',
      instructions: [
        '1. Acesse o painel do Supabase',
        '2. Vá para "Table Editor" > "atividades"',
        '3. Clique em "Add Column"',
        '4. Configure a nova coluna:',
        '   - Nome: inscritos',
        '   - Tipo: INTEGER',
        '   - Default: 0',
        '   - Nullable: Sim',
        '5. Clique em "Save"',
        '6. Teste novamente esta página'
      ]
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-blue-50 p-8">
      <Card className="max-w-4xl mx-auto shadow-lg">
        <CardHeader className="bg-ti-gradient text-white rounded-t-lg p-6">
          <CardTitle className="text-3xl flex items-center">
            <Users className="h-8 w-8 mr-3" />
            Adicionar Coluna Inscritos
          </CardTitle>
          <CardDescription className="text-white/80">
            Adicionar coluna "inscritos" na tabela atividades para contar quantos alunos estão inscritos.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="flex space-x-4 flex-wrap">
            <Button 
              onClick={checkCurrentStructure}
              disabled={loading}
              variant="outline"
            >
              <Database className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Verificar Estrutura
            </Button>

            <Button 
              onClick={testInscritosColumn}
              disabled={loading}
              className="bg-ti-orange hover:bg-ti-orange/90"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Testar Coluna
            </Button>

            <Button 
              onClick={testUpdateInscritos}
              disabled={loading}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              <Wrench className="h-4 w-4 mr-2" />
              Testar Atualização
            </Button>

            <Button 
              onClick={showManualInstructions}
              disabled={loading}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              <Users className="h-4 w-4 mr-2" />
              Instruções Manuais
            </Button>
          </div>

          {result && (
            <div className="space-y-4">
              {result.success ? (
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                    <span className="text-green-800 font-medium">{result.message}</span>
                  </div>
                  
                  {result.hasInscritos !== undefined && (
                    <div className="mt-3 space-y-2 text-green-700">
                      <p>✅ Coluna inscritos: {result.hasInscritos ? 'Existe' : 'Não existe'}</p>
                      <p>📊 Total de colunas: {result.availableColumns?.length || 0}</p>
                    </div>
                  )}

                  {result.instructions && (
                    <div className="mt-3">
                      <p className="font-semibold text-green-800 mb-2">Instruções para adicionar coluna:</p>
                      <ol className="text-green-700 text-sm space-y-1 list-decimal list-inside">
                        {result.instructions.map((instruction: string, index: number) => (
                          <li key={index}>{instruction}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {result.availableColumns && (
                    <div className="mt-3">
                      <p className="font-semibold text-green-800 mb-2">Colunas disponíveis:</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {result.availableColumns.map((col: string) => (
                          <span key={col} className={`text-xs px-2 py-1 rounded ${
                            col === 'inscritos' 
                              ? 'bg-green-200 text-green-800 font-bold' 
                              : 'bg-green-100 text-green-700'
                          }`}>
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.testData && (
                    <div className="mt-3">
                      <p className="font-semibold text-green-800 mb-2">Dados do teste:</p>
                      <pre className="text-xs bg-green-100 text-green-800 p-2 rounded overflow-x-auto">
                        {JSON.stringify(result.testData, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <XCircle className="h-5 w-5 text-red-500 mr-2" />
                    <span className="text-red-800 font-medium">Erro</span>
                  </div>
                  <p className="text-red-700 mt-2">{result.error}</p>
                </div>
              )}
            </div>
          )}

          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2">O que é necessário:</h4>
            <ul className="text-blue-700 space-y-1 text-sm">
              <li>• Adicionar coluna <code>inscritos</code> (INTEGER, DEFAULT 0) na tabela <code>atividades</code></li>
              <li>• Esta coluna vai contar quantos alunos estão inscritos em cada atividade</li>
              <li>• Será atualizada automaticamente quando fizer upload de CSV</li>
              <li>• Substitui a necessidade de vagas_ocupadas e vagas_totais</li>
            </ul>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <h4 className="font-semibold text-green-800 mb-2">Como fazer:</h4>
            <ul className="text-green-700 space-y-1 text-sm">
              <li>• Use "Verificar Estrutura" para ver o estado atual</li>
              <li>• Use "Instruções Manuais" para adicionar via painel do Supabase</li>
              <li>• Use "Testar Coluna" para verificar se foi adicionada</li>
              <li>• Use "Testar Atualização" para verificar se consegue atualizar</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
