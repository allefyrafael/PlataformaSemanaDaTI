'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { AtividadeInsert } from '@/types/database'

export default function NovaAtividadePage() {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<Omit<AtividadeInsert, 'id'>>({
    nome: '',
    descricao: '',
    horario_inicio: '',
    horario_fim: '',
    sala: '',
    dia: 1,
    turno: 'matutino',
    professor_responsavel: '',
    vagas_totais: 0,
    ativo: true
  })

  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user || user.tipo !== 'admin') {
      alert('Acesso negado')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase
        .from('atividades')
        .insert([formData])

      if (error) throw error

      alert('Atividade criada com sucesso!')
      router.push('/admin/atividades')
    } catch (error) {
      console.error('Erro ao criar atividade:', error)
      alert('Erro ao criar atividade. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  if (!user || user.tipo !== 'admin') {
    return null
  }

  return (
    <AdminLayout currentPage="atividades">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Nova Atividade</h2>
            <p className="text-gray-600">Cadastre uma nova atividade para a Semana da TI</p>
          </div>
        </div>

        {/* Formulário */}
        <Card>
          <CardHeader>
            <CardTitle>Informações da Atividade</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nome da atividade */}
              <div className="space-y-2">
                <label htmlFor="nome" className="text-sm font-medium">
                  Nome da Atividade *
                </label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  placeholder="Ex: Git like a Pro (git, VSCode, ssh)"
                  required
                />
              </div>

              {/* Descrição */}
              <div className="space-y-2">
                <label htmlFor="descricao" className="text-sm font-medium">
                  Descrição
                </label>
                <textarea
                  id="descricao"
                  value={formData.descricao}
                  onChange={(e) => handleInputChange('descricao', e.target.value)}
                  placeholder="Descreva a atividade..."
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  rows={3}
                />
              </div>

              {/* Horários */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="horario_inicio" className="text-sm font-medium">
                    Horário de Início *
                  </label>
                  <Input
                    id="horario_inicio"
                    type="time"
                    value={formData.horario_inicio}
                    onChange={(e) => handleInputChange('horario_inicio', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="horario_fim" className="text-sm font-medium">
                    Horário de Fim *
                  </label>
                  <Input
                    id="horario_fim"
                    type="time"
                    value={formData.horario_fim}
                    onChange={(e) => handleInputChange('horario_fim', e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Sala */}
              <div className="space-y-2">
                <label htmlFor="sala" className="text-sm font-medium">
                  Sala *
                </label>
                <Input
                  id="sala"
                  value={formData.sala}
                  onChange={(e) => handleInputChange('sala', e.target.value)}
                  placeholder="Ex: M107, Auditório Central, B106"
                  required
                />
              </div>

              {/* Dia e Turno */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="dia" className="text-sm font-medium">
                    Dia do Evento *
                  </label>
                  <select
                    id="dia"
                    value={formData.dia}
                    onChange={(e) => handleInputChange('dia', Number(e.target.value))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    required
                  >
                    <option value={1}>Dia 1 (22/09)</option>
                    <option value={2}>Dia 2 (23/09)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label htmlFor="turno" className="text-sm font-medium">
                    Turno *
                  </label>
                  <select
                    id="turno"
                    value={formData.turno}
                    onChange={(e) => handleInputChange('turno', e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    required
                  >
                    <option value="matutino">Matutino</option>
                    <option value="noturno">Noturno</option>
                  </select>
                </div>
              </div>

              {/* Professor responsável */}
              <div className="space-y-2">
                <label htmlFor="professor_responsavel" className="text-sm font-medium">
                  Professor Responsável
                </label>
                <Input
                  id="professor_responsavel"
                  value={formData.professor_responsavel}
                  onChange={(e) => handleInputChange('professor_responsavel', e.target.value)}
                  placeholder="Nome do professor responsável"
                />
              </div>

              {/* Vagas totais */}
              <div className="space-y-2">
                <label htmlFor="vagas_totais" className="text-sm font-medium">
                  Vagas Totais
                </label>
                <Input
                  id="vagas_totais"
                  type="number"
                  min="0"
                  value={formData.vagas_totais}
                  onChange={(e) => handleInputChange('vagas_totais', Number(e.target.value))}
                  placeholder="Número máximo de vagas (0 = ilimitado)"
                />
              </div>

              {/* Status ativo */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="ativo"
                  checked={formData.ativo}
                  onChange={(e) => handleInputChange('ativo', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-ti-orange focus:ring-ti-orange"
                />
                <label htmlFor="ativo" className="text-sm font-medium">
                  Atividade ativa (aparecerá nas listagens)
                </label>
              </div>

              {/* Botões */}
              <div className="flex gap-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="loading-spinner mr-2 w-4 h-4 border-2"></div>
                      Salvando...
                    </div>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Atividade
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
