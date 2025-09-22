'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { AuthUser } from '@/lib/auth'

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  login: (user: AuthUser) => void
  logout: () => void
  isAdmin: () => boolean
  isVolunteer: () => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Verificar se há um usuário logado no localStorage
    const storedUser = localStorage.getItem('auth-user')
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        console.error('Erro ao carregar usuário do localStorage:', error)
        localStorage.removeItem('auth-user')
      }
    }
    setLoading(false)
  }, [])

  const login = (user: AuthUser) => {
    setUser(user)
    localStorage.setItem('auth-user', JSON.stringify(user))
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('auth-user')
  }

  const isAdmin = () => user?.tipo === 'admin'
  const isVolunteer = () => user?.tipo === 'voluntario'

  const value = {
    user,
    loading,
    login,
    logout,
    isAdmin,
    isVolunteer
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}
