'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  ArrowLeft, 
  UserPlus, 
  CheckCircle,
  AlertCircle,
  Clock,
  Mail,
  GraduationCap
} from 'lucide-react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { validateMatricula, validateEmail } from '@/lib/utils'

interface WaitlistForm {
  matricula: string
  nome: string
  email: string
  curso: string
  atividade_solicitada: string
}

export default function ListaEsperaPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const matriculaParam = searchParams.get('matricula') || ''

  const [formData, setFormData] = useState<WaitlistForm>({
    matricula: matriculaParam,
    nome: '',
    email: '',
    curso: '',
    atividade_solicitada: ''
  })
  const [atividades, setAtividades] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{
    type: 'success' | 'error' | 'warning'
    message: string
  } | null>(null)

  useEffect(() => {
    loadAtividades()
  }, [])

  const loadAtividades = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('atividades')
        .select('id, nome, dia, turno, sala')
        .eq('ativo', true)
        .order('dia')
        .order('turno')
        .order('nome')

      if (error) throw error
      setAtividades(data || [])
    } catch (error) {
      console.error('Erro ao carregar atividades:', error)
      setResult({
        type: 'error',
        message: 'Erro ao carregar lista de atividades'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof WaitlistForm, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Limpar resultado anterior
    if (result) {
      setResult(null)
    }
  }

  const validateForm = (): string | null => {
    if (!formData.matricula.trim()) {
      return 'Matrícula é obrigatória'
    }

    if (!validateMatricula(formData.matricula)) {
      return 'Formato de matrícula inválido (use UC12345678)'
    }

    if (!formData.nome.trim()) {
      return 'Nome é obrigatório'
    }

    if (formData.nome.trim().length < 3) {
      return 'Nome deve ter pelo menos 3 caracteres'
    }

    if (!formData.email.trim()) {
      return 'Email é obrigatório'
    }

    if (!validateEmail(formData.email)) {
      return 'Email inválido'
    }

    if (!formData.curso.trim()) {
      return 'Curso é obrigatório'
    }

    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const validationError = validateForm()
    if (validationError) {
      setResult({
        type: 'error',
        message: validationError
      })
      return
    }

    setSubmitting(true)
    setResult(null)

    try {
      // Verificar se já existe uma solicitação para essa matrícula
      const { data: existing, error: existingError } = await supabase
        .from('lista_espera')
        .select('id, status')
        .eq('matricula', formData.matricula)
        .single()

      if (existing) {
        setResult({
          type: 'warning',
          message: `Já existe uma solicitação para esta matrícula com status: ${existing.status}`
        })
        return
      }

      // Verificar se o aluno já está cadastrado no sistema
      const { data: aluno } = await supabase
        .from('alunos')
        .select('id')
        .eq('matricula', formData.matricula)
        .single()

      if (aluno) {
        setResult({
          type: 'warning',
          message: 'Esta matrícula já está cadastrada no sistema. Verifique suas atividades na página inicial.'
        })
        return
      }

      // Inserir na lista de espera
      const { error } = await supabase
        .from('lista_espera')
        .insert([{
          matricula: formData.matricula,
          nome: formData.nome,
          email: formData.email,
          curso: formData.curso,
          atividade_solicitada: formData.atividade_solicitada || null,
          status: 'pendente'
        }])

      if (error) {
        throw error
      }

      setResult({
        type: 'success',
        message: 'Solicitação enviada com sucesso! Aguarde a análise do administrador.'
      })

      // Limpar formulário
      setFormData({
        matricula: '',
        nome: '',
        email: '',
        curso: '',
        atividade_solicitada: ''
      })

    } catch (error) {
      console.error('Erro ao enviar solicitação:', error)
      setResult({
        type: 'error',
        message: 'Erro ao enviar solicitação. Tente novamente.'
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-ti-gradient flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Cabeçalho */}
        <div className="mb-6">
          <Link href="/aluno">
            <Button variant="ghost" className="text-white hover:bg-white/10 mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          
          <div className="text-center text-white mb-8">
            <h1 className="text-4xl font-bold mb-2">Lista de Espera</h1>
            <p className="text-lg text-white/90">
              Cadastre-se para participar da Semana da TI
            </p>
          </div>
        </div>

        {/* Formulário */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserPlus className="h-5 w-5 mr-2 text-ti-blue" />
              Solicitação de Cadastro
            </CardTitle>
            <CardDescription>
              Preencha seus dados para entrar na lista de espera. Você será notificado quando houver vagas disponíveis.
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Matrícula */}
              <div className="space-y-2">
                <label htmlFor="matricula" className="text-sm font-medium">
                  Matrícula *
                </label>
                <Input
                  id="matricula"
                  value={formData.matricula}
                  onChange={(e) => handleInputChange('matricula', e.target.value.toUpperCase())}
                  placeholder="UC12345678"
                  maxLength={10}
                  required
                />
              </div>

              {/* Nome */}
              <div className="space-y-2">
                <label htmlFor="nome" className="text-sm font-medium">
                  Nome Completo *
                </label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  placeholder="Seu nome completo"
                  required
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email *
                </label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="seu@email.com"
                  required
                />
              </div>

              {/* Curso */}
              <div className="space-y-2">
                <label htmlFor="curso" className="text-sm font-medium">
                  Curso *
                </label>
                <Input
                  id="curso"
                  value={formData.curso}
                  onChange={(e) => handleInputChange('curso', e.target.value)}
                  placeholder="Ex: Ciência da Computação"
                  required
                />
              </div>

              {/* Atividade desejada (opcional) */}
              <div className="space-y-2">
                <label htmlFor="atividade_solicitada" className="text-sm font-medium">
                  Atividade de Interesse (opcional)
                </label>
                <select
                  id="atividade_solicitada"
                  value={formData.atividade_solicitada}
                  onChange={(e) => handleInputChange('atividade_solicitada', e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  disabled={loading}
                >
                  <option value="">Selecione uma atividade (opcional)</option>
                  {atividades.map((atividade) => (
                    <option key={atividade.id} value={atividade.nome}>
                      {atividade.nome} - Dia {atividade.dia} ({atividade.turno}) - {atividade.sala}
                    </option>
                  ))}
                </select>
              </div>

              {/* Resultado */}
              {result && (
                <div className={`p-4 rounded-lg border ${
                  result.type === 'success' ? 'bg-green-50 border-green-200' :
                  result.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                  'bg-red-50 border-red-200'
                }`}>
                  <div className="flex items-start">
                    {result.type === 'success' && <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 mr-3" />}
                    {result.type === 'warning' && <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />}
                    {result.type === 'error' && <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-3" />}
                    <p className={`${
                      result.type === 'success' ? 'text-green-800' :
                      result.type === 'warning' ? 'text-yellow-800' :
                      'text-red-800'
                    }`}>
                      {result.message}
                    </p>
                  </div>
                </div>
              )}

              {/* Botão submit */}
              <Button 
                type="submit" 
                className="w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <div className="flex items-center">
                    <div className="loading-spinner mr-2 w-4 h-4 border-2"></div>
                    Enviando...
                  </div>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Entrar na Lista de Espera
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Informações */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Informações Importantes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-ti-blue mb-2 flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  Processo de Análise
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Sua solicitação será analisada pela equipe</li>
                  <li>• O processo pode levar até 24 horas</li>
                  <li>• Você será notificado por email</li>
                  <li>• Vagas são limitadas por atividade</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-ti-orange mb-2 flex items-center">
                  <Mail className="h-4 w-4 mr-2" />
                  Próximos Passos
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Aguarde a confirmação por email</li>
                  <li>• Acesse novamente com sua matrícula</li>
                  <li>• Baixe seus QR Codes se aprovado</li>
                  <li>• Participe das atividades no horário</li>
                </ul>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <GraduationCap className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
                <div>
                  <h4 className="font-medium text-blue-800 mb-1">Dica Importante</h4>
                  <p className="text-sm text-blue-700">
                    Se você já está inscrito nas atividades, não precisa entrar na lista de espera. 
                    Use a página inicial para consultar suas atividades pela matrícula.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
