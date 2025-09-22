'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { AuthService } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Eye, EyeOff, UserCog, Users } from 'lucide-react'
import Link from 'next/link'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, user } = useAuth()
  
  const tipo = searchParams.get('tipo') as 'admin' | 'voluntario' || 'admin'

  useEffect(() => {
    if (user) {
      if (user.tipo === 'admin') {
        router.push('/admin')
      } else if (user.tipo === 'voluntario') {
        router.push('/voluntario')
      }
    }
  }, [user, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await AuthService.login({ email, senha })
      
      if (!user) {
        setError('Email ou senha inválidos')
        return
      }

      if (user.tipo !== tipo) {
        setError(`Usuário não autorizado para acesso como ${tipo}`)
        return
      }

      login(user)
      
      // Redirecionamento será feito pelo useEffect
    } catch (err) {
      setError('Erro ao fazer login. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const getIcon = () => {
    return tipo === 'admin' ? (
      <UserCog className="h-8 w-8 text-white" />
    ) : (
      <Users className="h-8 w-8 text-white" />
    )
  }

  const getTitle = () => {
    return tipo === 'admin' ? 'Acesso Administrativo' : 'Acesso Voluntário'
  }

  const getDescription = () => {
    return tipo === 'admin' 
      ? 'Entre com suas credenciais de administrador'
      : 'Entre com suas credenciais de voluntário'
  }

  if (user) {
    return null // Redirecionamento já aconteceu
  }

  return (
    <div className="min-h-screen bg-ti-gradient flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Botão voltar */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="text-white hover:bg-white/10">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
        </div>

        {/* Card de login */}
        <Card className="w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-ti-gradient rounded-full w-16 h-16 flex items-center justify-center">
              {getIcon()}
            </div>
            <CardTitle className="text-2xl text-ti-blue">
              {getTitle()}
            </CardTitle>
            <CardDescription>
              {getDescription()}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="senha" className="text-sm font-medium">
                  Senha
                </label>
                <div className="relative">
                  <Input
                    id="senha"
                    type={showPassword ? "text" : "password"}
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="loading-spinner mr-2 w-4 h-4 border-2"></div>
                    Entrando...
                  </div>
                ) : (
                  'Entrar'
                )}
              </Button>
            </form>

          </CardContent>
        </Card>

        {/* Informações adicionais */}
        <div className="mt-6 text-center text-white/80 text-sm">
          <p>Sistema de Controle de Presença</p>
          <p>Semana da TI • UCB • 2025</p>
        </div>
      </div>
    </div>
  )
}
