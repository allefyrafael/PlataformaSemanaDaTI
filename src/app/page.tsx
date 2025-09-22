'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Users, 
  UserCog, 
  GraduationCap, 
  QrCode,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  Star,
  ArrowRight,
  Sparkles,
  Smartphone,
  BookOpen,
  Trophy,
  Shield,
  BarChart3,
  FileText,
  Database
} from 'lucide-react'

export default function HomePage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      if (user?.tipo === 'admin') {
        router.push('/admin')
      } else if (user?.tipo === 'voluntario') {
        router.push('/voluntario')
      }
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-300 via-orange-400 to-blue-500">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (user) {
    return null // Redirecionamento já aconteceu
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-200 via-orange-300 to-blue-400 relative overflow-hidden">
      {/* Background Elements - Menos saturados */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-32 h-32 bg-yellow-200 rounded-full opacity-15 animate-pulse"></div>
        <div className="absolute top-40 right-32 w-24 h-24 bg-pink-200 rounded-full opacity-15 animate-pulse delay-1000"></div>
        <div className="absolute bottom-32 left-32 w-28 h-28 bg-purple-200 rounded-full opacity-15 animate-pulse delay-2000"></div>
        <div className="absolute bottom-20 right-20 w-20 h-20 bg-yellow-300 rounded-full opacity-20 animate-pulse delay-500"></div>
        <div className="absolute top-1/2 left-1/4 w-16 h-16 bg-blue-200 rounded-full opacity-15 animate-pulse delay-3000"></div>
        <div className="absolute top-1/3 right-1/4 w-12 h-12 bg-orange-200 rounded-full opacity-20 animate-pulse delay-1500"></div>
        
        {/* Elementos geométricos criativos */}
        <div className="absolute top-1/4 left-1/3 w-8 h-8 bg-white/20 rotate-45 animate-pulse delay-700"></div>
        <div className="absolute bottom-1/4 right-1/3 w-6 h-6 bg-white/20 rounded-full animate-pulse delay-1200"></div>
        <div className="absolute top-2/3 left-1/5 w-10 h-10 bg-white/15 rotate-12 animate-pulse delay-1800"></div>
      </div>

      {/* Cabeçalho */}
      <header className="relative z-10 bg-white/15 backdrop-blur-sm border-b border-white/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-white/90 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                <QrCode className="h-7 w-7 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white drop-shadow-lg">Semana da TI</h1>
                <p className="text-white/90 text-sm">Controle de Presença Inteligente</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                className="text-white hover:bg-white/20 px-6 py-2 backdrop-blur-sm"
                onClick={() => router.push('/login?tipo=admin')}
              >
                <UserCog className="h-4 w-4 mr-2" />
                Administrador
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-20">
          <div className="flex items-center justify-center mb-6">
            <GraduationCap className="h-16 w-16 text-yellow-200 mr-4 drop-shadow-lg" />
            <h2 className="text-6xl font-bold text-white drop-shadow-lg">
              Olá, estudante!
            </h2>
          </div>
          <h3 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            PARTICIPE DA SEMANA ACADÊMICA DOS CURSOS DE TI
          </h3>
          <p className="text-2xl text-white/90 mb-6 drop-shadow-md">Convivências e Tecnologias</p>
          
          <div className="flex items-center justify-center mb-8">
            <Calendar className="h-8 w-8 text-yellow-200 mr-3 drop-shadow-lg" />
            <span className="text-3xl font-bold text-white drop-shadow-lg">22 E 23 / SETEMBRO</span>
          </div>
          <p className="text-xl text-white/80 mb-12 drop-shadow-md">Campus Taguatinga</p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Button 
              size="lg" 
              className="bg-white/95 text-blue-600 hover:bg-white px-12 py-6 text-xl font-semibold shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 backdrop-blur-sm"
              onClick={() => router.push('/aluno')}
            >
              <GraduationCap className="h-6 w-6 mr-3" />
              Consultar Minhas Atividades
              <ArrowRight className="h-6 w-6 ml-3" />
            </Button>
          </div>
        </div>


        {/* Cards de Funcionalidades */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
          {/* Card Aluno */}
          <Card className="glass-card shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 group">
            <CardHeader className="text-center pb-4">
              <div className="w-20 h-20 bg-gradient-to-r from-orange-400 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <GraduationCap className="h-10 w-10 text-white" />
              </div>
              <CardTitle className="text-3xl text-blue-600 mb-2">Estudante</CardTitle>
              <CardDescription className="text-lg text-gray-600">
                Consulte suas atividades e QR codes personalizados
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <ul className="text-left space-y-3 mb-8">
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Consultar por matrícula</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Ver suas atividades</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>QR Code personalizado</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Lista de espera</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Horários e salas</span>
                </li>
              </ul>
              <Button 
                className="w-full bg-gradient-to-r from-orange-400 to-blue-500 hover:from-orange-500 hover:to-blue-600 text-white py-4 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                onClick={() => router.push('/aluno')}
              >
                Consultar Atividades
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Card Voluntário */}
          <Card className="glass-card shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 group">
            <CardHeader className="text-center pb-4">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-orange-400 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <Users className="h-10 w-10 text-white" />
              </div>
              <CardTitle className="text-3xl text-blue-600 mb-2">Voluntário</CardTitle>
              <CardDescription className="text-lg text-gray-600">
                Gerencie presenças das suas atividades
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <ul className="text-left space-y-3 mb-8">
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Scanner de presença</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Validar estudantes</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Ver listas de inscritos</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Relatórios das atividades</span>
                </li>
                <li className="flex items-center text-gray-700">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Lista de espera</span>
                </li>
              </ul>
              <Button 
                className="w-full bg-gradient-to-r from-blue-500 to-orange-400 hover:from-blue-600 hover:to-orange-500 text-white py-4 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                onClick={() => router.push('/login?tipo=voluntario')}
              >
                Entrar como Voluntário
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* O QUE TEREMOS */}
        <Card className="glass-card shadow-2xl mb-20">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Trophy className="h-8 w-8 text-yellow-500 mr-3" />
              <CardTitle className="text-4xl text-blue-600">O QUE TEREMOS:</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl shadow-lg">
                <BookOpen className="h-12 w-12 text-orange-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-orange-600 mb-2">Palestras</h3>
                <p className="text-gray-700">Com profissionais renomados da área de T.I</p>
              </div>
              <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl shadow-lg">
                <Smartphone className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-blue-600 mb-2">Oficinas</h3>
                <p className="text-gray-700">Aprendizado prático e hands-on</p>
              </div>
              <div className="text-center p-6 bg-gradient-to-r from-green-50 to-green-100 rounded-xl shadow-lg">
                <Sparkles className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-green-600 mb-2">Apresentações</h3>
                <p className="text-gray-700">Projetos abordando temas atuais</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Informações do Evento */}
        <Card className="glass-card shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl text-blue-600 mb-4">2025 Semana da TI - Sistema de Controle de Presença</CardTitle>
            <CardDescription className="text-xl text-gray-600">
              Evento dedicado à troca de conhecimento, inovação e integração entre estudantes e profissionais da área de tecnologia
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="flex flex-col items-center p-6 bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl shadow-lg">
                <Calendar className="h-16 w-16 text-orange-600 mb-4" />
                <h3 className="text-2xl font-bold text-orange-600 mb-2">Data</h3>
                <p className="text-lg text-gray-700">22 e 23 de Setembro</p>
              </div>
              <div className="flex flex-col items-center p-6 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl shadow-lg">
                <Clock className="h-16 w-16 text-blue-600 mb-4" />
                <h3 className="text-2xl font-bold text-blue-600 mb-2">Horários</h3>
                <p className="text-lg text-gray-700">Matutino e Noturno</p>
              </div>
              <div className="flex flex-col items-center p-6 bg-gradient-to-r from-green-50 to-green-100 rounded-xl shadow-lg">
                <MapPin className="h-16 w-16 text-green-600 mb-4" />
                <h3 className="text-2xl font-bold text-green-600 mb-2">Local</h3>
                <p className="text-lg text-gray-700">Campus Taguatinga</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Rodapé */}
      <footer className="relative z-10 bg-white/15 backdrop-blur-sm border-t border-white/30 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center text-white/90">
            <div className="flex items-center justify-center mb-4">
              <GraduationCap className="h-8 w-8 text-yellow-200 mr-3 drop-shadow-lg" />
              <h4 className="text-2xl font-bold drop-shadow-lg">Universidade Católica de Brasília</h4>
            </div>
            <p className="text-lg mb-2 drop-shadow-md">&copy; 2025 Semana da TI - Sistema de Controle de Presença</p>
            <p className="text-sm drop-shadow-md">Todos os direitos reservados a Allefy Rafael</p>
          </div>
        </div>
      </footer>
    </div>
  )
}