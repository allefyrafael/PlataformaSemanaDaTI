'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/layout/AdminLayout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  UserCheck,
  Search,
  Filter
} from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase'
import { AuthUser } from '@/lib/auth'
import bcrypt from 'bcryptjs'

interface UsuarioCompleto extends AuthUser {
  created_at: string
  updated_at: string
}

export default function UsuariosPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [usuarios, setUsuarios] = useState<UsuarioCompleto[]>([])
  const [loadingUsuarios, setLoadingUsuarios] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'admin' | 'voluntario'>('all')
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UsuarioCompleto | null>(null)
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    tipo: 'voluntario' as 'admin' | 'voluntario'
  })

  useEffect(() => {
    if (!loading && (!user || user.tipo !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user && user.tipo === 'admin') {
      loadUsuarios()
    }
  }, [user])

  const loadUsuarios = async () => {
    try {
      setLoadingUsuarios(true)
      const { data, error } = await supabaseAdmin
        .from('usuarios')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setUsuarios(data || [])
    } catch (error) {
      console.error('Erro ao carregar usuários:', error)
    } finally {
      setLoadingUsuarios(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      // Criptografar a senha
      const hashedPassword = await bcrypt.hash(formData.senha, 10)
      
      const { data, error } = await supabaseAdmin
        .from('usuarios')
        .insert([{
          ...formData,
          senha: hashedPassword
        }])
        .select()
        .single()

      if (error) throw error
      
      setUsuarios([data, ...usuarios])
      setShowModal(false)
      setFormData({ nome: '', email: '', senha: '', tipo: 'voluntario' })
      alert('Usuário criado com sucesso!')
    } catch (error: any) {
      console.error('Erro ao criar usuário:', error)
      alert(`Erro ao criar usuário: ${error.message}`)
    }
  }

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    try {
      const updateData = { ...formData }
      
      // Se uma nova senha foi fornecida, criptografá-la
      if (updateData.senha) {
        updateData.senha = await bcrypt.hash(updateData.senha, 10)
      } else {
        // Se não foi fornecida, remover do objeto para manter a senha atual
        delete updateData.senha
      }

      const { data, error } = await supabaseAdmin
        .from('usuarios')
        .update(updateData)
        .eq('id', editingUser.id)
        .select()
        .single()

      if (error) throw error
      
      setUsuarios(usuarios.map(u => u.id === editingUser.id ? data : u))
      setShowModal(false)
      setEditingUser(null)
      setFormData({ nome: '', email: '', senha: '', tipo: 'voluntario' })
      alert('Usuário atualizado com sucesso!')
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error)
      alert(`Erro ao atualizar usuário: ${error.message}`)
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return

    try {
      const { error } = await supabaseAdmin
        .from('usuarios')
        .delete()
        .eq('id', userId)

      if (error) throw error
      
      setUsuarios(usuarios.filter(u => u.id !== userId))
      alert('Usuário excluído com sucesso!')
    } catch (error: any) {
      console.error('Erro ao excluir usuário:', error)
      alert(`Erro ao excluir usuário: ${error.message}`)
    }
  }

  const openEditModal = (usuario: UsuarioCompleto) => {
    setEditingUser(usuario)
    setFormData({
      nome: usuario.nome,
      email: usuario.email,
      senha: '',
      tipo: usuario.tipo
    })
    setShowModal(true)
  }

  const openCreateModal = () => {
    setEditingUser(null)
    setFormData({ nome: '', email: '', senha: '', tipo: 'voluntario' })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingUser(null)
    setFormData({ nome: '', email: '', senha: '', tipo: 'voluntario' })
  }

  const filteredUsuarios = usuarios.filter(usuario => {
    const matchesSearch = usuario.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         usuario.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterType === 'all' || usuario.tipo === filterType
    return matchesSearch && matchesFilter
  })

  if (loading || loadingUsuarios) {
    return (
      <AdminLayout currentPage="usuarios">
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
    <AdminLayout currentPage="usuarios">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Gerenciar Usuários</h2>
            <p className="text-gray-600">Administre usuários e voluntários do sistema</p>
          </div>
          <Button onClick={openCreateModal} className="bg-ti-orange hover:bg-ti-orange/90">
            <Plus className="h-4 w-4 mr-2" />
            Novo Usuário
          </Button>
        </div>

        {/* Filtros */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Buscar</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="search"
                    placeholder="Buscar por nome ou email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="md:w-48">
                <Label htmlFor="filter">Tipo</Label>
                <select
                  id="filter"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                >
                  <option value="all">Todos</option>
                  <option value="admin">Administradores</option>
                  <option value="voluntario">Voluntários</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de usuários */}
        <div className="grid gap-4">
          {filteredUsuarios.map((usuario) => (
            <Card key={usuario.id}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-3 rounded-full ${
                      usuario.tipo === 'admin' ? 'bg-red-100' : 'bg-blue-100'
                    }`}>
                      <UserCheck className={`h-6 w-6 ${
                        usuario.tipo === 'admin' ? 'text-red-600' : 'text-blue-600'
                      }`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{usuario.nome}</h3>
                      <p className="text-gray-600">{usuario.email}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          usuario.tipo === 'admin' 
                            ? 'bg-red-100 text-red-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {usuario.tipo === 'admin' ? 'Administrador' : 'Voluntário'}
                        </span>
                        <span className="text-xs text-gray-500">
                          Criado em {new Date(usuario.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(usuario)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    {usuario.id !== user.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteUser(usuario.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Excluir
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredUsuarios.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500 text-lg">Nenhum usuário encontrado</p>
            </CardContent>
          </Card>
        )}

        {/* Modal de criação/edição */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle>
                  {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                </CardTitle>
                <CardDescription>
                  {editingUser ? 'Atualize as informações do usuário' : 'Preencha os dados do novo usuário'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={editingUser ? handleEditUser : handleCreateUser} className="space-y-4">
                  <div>
                    <Label htmlFor="nome">Nome</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="senha">
                      Senha {editingUser && '(deixe em branco para manter a atual)'}
                    </Label>
                    <Input
                      id="senha"
                      type="password"
                      value={formData.senha}
                      onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
                      required={!editingUser}
                    />
                  </div>
                  <div>
                    <Label htmlFor="tipo">Tipo</Label>
                    <select
                      id="tipo"
                      value={formData.tipo}
                      onChange={(e) => setFormData({ ...formData, tipo: e.target.value as any })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-ti-orange focus:border-transparent"
                    >
                      <option value="voluntario">Voluntário</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={closeModal}>
                      Cancelar
                    </Button>
                    <Button type="submit" className="bg-ti-orange hover:bg-ti-orange/90">
                      {editingUser ? 'Atualizar' : 'Criar'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
