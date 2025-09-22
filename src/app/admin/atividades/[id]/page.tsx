'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, Save, Trash2, Calendar, Clock, MapPin, User } from 'lucide-react'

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
  ativo: boolean
}

export default function EditAtividade() {
  const { user } = useAuth()
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [atividade, setAtividade] = useState<Atividade | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Estados do formulário
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    horario_inicio: '',
    horario_fim: '',
    sala: '',
    dia: 1,
    turno: 'matutino',
    ativo: true
  })

  useEffect(() => {
    if (user?.tipo !== 'admin') {
      router.push('/login')
      return
    }

    if (id) {
      loadAtividade()
    }
  }, [id, user])

  const loadAtividade = async () => {
    try {
      setLoading(true)
      console.log(`📋 Carregando atividade ID: ${id}`)

      const { data, error } = await supabase
        .from('atividades')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        console.error('Erro ao carregar atividade:', error)
        alert('Erro ao carregar atividade: ' + error.message)
        router.push('/admin/atividades')
        return
      }

      if (!data) {
        alert('Atividade não encontrada')
        router.push('/admin/atividades')
        return
      }

      console.log('✅ Atividade carregada:', data)
      setAtividade(data)
      setFormData({
        nome: data.nome || '',
        descricao: data.descricao || '',
        horario_inicio: data.horario_inicio || '',
        horario_fim: data.horario_fim || '',
        sala: data.sala || '',
        dia: data.dia || 1,
        turno: data.turno || 'matutino',
        ativo: data.ativo !== false
      })

    } catch (error: any) {
      console.error('Erro:', error)
      alert('Erro ao carregar atividade: ' + error.message)
      router.push('/admin/atividades')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      console.log('💾 Salvando atividade:', formData)

      // Validações
      if (!formData.nome.trim()) {
        alert('Nome da atividade é obrigatório')
        return
      }
      if (!formData.sala.trim()) {
        alert('Sala é obrigatória')
        return
      }
      if (!formData.horario_inicio || !formData.horario_fim) {
        alert('Horários são obrigatórios')
        return
      }

      const { error } = await supabase
        .from('atividades')
        .update({
          nome: formData.nome.trim(),
          descricao: formData.descricao.trim(),
          horario_inicio: formData.horario_inicio,
          horario_fim: formData.horario_fim,
          sala: formData.sala.trim(),
          dia: formData.dia,
          turno: formData.turno,
          ativo: formData.ativo
        })
        .eq('id', id)

      if (error) {
        console.error('Erro ao salvar:', error)
        alert('Erro ao salvar atividade: ' + error.message)
        return
      }

      console.log('✅ Atividade salva com sucesso')
      alert('Atividade atualizada com sucesso!')
      router.push('/admin/atividades')

    } catch (error: any) {
      console.error('Erro:', error)
      alert('Erro ao salvar atividade: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir esta atividade? Esta ação não pode ser desfeita.')) {
      return
    }

    try {
      setDeleting(true)
      console.log('🗑️ Excluindo atividade:', id)

      const { error } = await supabase
        .from('atividades')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Erro ao excluir:', error)
        alert('Erro ao excluir atividade: ' + error.message)
        return
      }

      console.log('✅ Atividade excluída com sucesso')
      alert('Atividade excluída com sucesso!')
      router.push('/admin/atividades')

    } catch (error: any) {
      console.error('Erro:', error)
      alert('Erro ao excluir atividade: ' + error.message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-500">Carregando atividade...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!atividade) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-red-500">Atividade não encontrada</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Button
          onClick={() => router.push('/admin/atividades')}
          variant="outline"
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar para Atividades
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Editar Atividade</h1>
            <p className="text-gray-600 mt-2">
              Dia {atividade.dia} ({atividade.dia === 1 ? '22/09' : '23/09'}) • {atividade.turno === 'matutino' ? 'Matutino' : 'Noturno'}
              {atividade.inscritos !== undefined && (
                <span className="ml-4 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {atividade.inscritos} inscritos
                </span>
              )}
            </p>
          </div>
          
          <Button
            onClick={handleDelete}
            variant="destructive"
            disabled={deleting}
            className="ml-4"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {deleting ? 'Excluindo...' : 'Excluir'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Informações Básicas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Informações Básicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="nome">Nome da Atividade *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => handleInputChange('nome', e.target.value)}
                placeholder="Ex: Workshop de React"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => handleInputChange('descricao', e.target.value)}
                placeholder="Descrição detalhada da atividade..."
                rows={3}
                className="mt-1"
              />
            </div>


            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="ativo"
                checked={formData.ativo}
                onChange={(e) => handleInputChange('ativo', e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="ativo">Atividade ativa</Label>
            </div>
          </CardContent>
        </Card>

        {/* Horário e Local */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Horário e Local
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dia">Dia *</Label>
                <Select value={formData.dia.toString()} onValueChange={(value) => handleInputChange('dia', parseInt(value))}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Dia 1 (22/09)</SelectItem>
                    <SelectItem value="2">Dia 2 (23/09)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="turno">Turno *</Label>
                <Select value={formData.turno} onValueChange={(value) => handleInputChange('turno', value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="matutino">Matutino</SelectItem>
                    <SelectItem value="noturno">Noturno</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="horario_inicio">Horário de Início *</Label>
                <Input
                  id="horario_inicio"
                  type="time"
                  value={formData.horario_inicio}
                  onChange={(e) => handleInputChange('horario_inicio', e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="horario_fim">Horário de Fim *</Label>
                <Input
                  id="horario_fim"
                  type="time"
                  value={formData.horario_fim}
                  onChange={(e) => handleInputChange('horario_fim', e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="sala">Sala *</Label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="sala"
                  value={formData.sala}
                  onChange={(e) => handleInputChange('sala', e.target.value)}
                  placeholder="Ex: M111, Auditório Central"
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Estatísticas */}
      {atividade.inscritos !== undefined && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Estatísticas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{atividade.inscritos}</div>
                <div className="text-sm text-blue-800">Total de Inscritos</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">-</div>
                <div className="text-sm text-green-800">Presenças</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-600">
                  {formData.ativo ? 'Ativa' : 'Inativa'}
                </div>
                <div className="text-sm text-gray-800">Status</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Botões de Ação */}
      <div className="flex justify-end gap-4 mt-8">
        <Button
          onClick={() => router.push('/admin/atividades')}
          variant="outline"
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>
    </div>
  )
}
