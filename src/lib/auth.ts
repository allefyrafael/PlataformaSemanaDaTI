import bcrypt from 'bcryptjs'
import { supabase } from './supabase'
import { Usuario } from '@/types/database'

export interface AuthUser {
  id: string
  nome: string
  email: string
  tipo: 'admin' | 'voluntario'
}

export interface LoginCredentials {
  email: string
  senha: string
}

export interface RegisterData {
  nome: string
  email: string
  senha: string
  tipo: 'admin' | 'voluntario'
}

export class AuthService {
  static async login(credentials: LoginCredentials): Promise<AuthUser | null> {
    try {
      const { data: user, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', credentials.email)
        .single()

      if (error || !user) {
        throw new Error('Usuário não encontrado')
      }

      const isValidPassword = await bcrypt.compare(credentials.senha, user.senha)
      
      if (!isValidPassword) {
        throw new Error('Senha inválida')
      }

      return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        tipo: user.tipo
      }
    } catch (error) {
      console.error('Erro no login:', error)
      return null
    }
  }

  static async register(data: RegisterData): Promise<AuthUser | null> {
    try {
      const hashedPassword = await bcrypt.hash(data.senha, 10)

      const { data: user, error } = await supabase
        .from('usuarios')
        .insert([
          {
            nome: data.nome,
            email: data.email,
            senha: hashedPassword,
            tipo: data.tipo
          }
        ])
        .select()
        .single()

      if (error) {
        throw new Error(error.message)
      }

      return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        tipo: user.tipo
      }
    } catch (error) {
      console.error('Erro no registro:', error)
      return null
    }
  }

  static async getUserById(id: string): Promise<AuthUser | null> {
    try {
      const { data: user, error } = await supabase
        .from('usuarios')
        .select('id, nome, email, tipo')
        .eq('id', id)
        .single()

      if (error || !user) {
        return null
      }

      return user as AuthUser
    } catch (error) {
      console.error('Erro ao buscar usuário:', error)
      return null
    }
  }

  static async updateUser(id: string, updates: Partial<Omit<RegisterData, 'senha'>>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('usuarios')
        .update(updates)
        .eq('id', id)

      return !error
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error)
      return false
    }
  }

  static async changePassword(id: string, newPassword: string): Promise<boolean> {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10)

      const { error } = await supabase
        .from('usuarios')
        .update({ senha: hashedPassword })
        .eq('id', id)

      return !error
    } catch (error) {
      console.error('Erro ao alterar senha:', error)
      return false
    }
  }

  static async deleteUser(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('usuarios')
        .delete()
        .eq('id', id)

      return !error
    } catch (error) {
      console.error('Erro ao deletar usuário:', error)
      return false
    }
  }

  static async listUsers(): Promise<AuthUser[]> {
    try {
      const { data: users, error } = await supabase
        .from('usuarios')
        .select('id, nome, email, tipo')
        .order('nome')

      if (error) {
        throw new Error(error.message)
      }

      return users as AuthUser[]
    } catch (error) {
      console.error('Erro ao listar usuários:', error)
      return []
    }
  }
}
