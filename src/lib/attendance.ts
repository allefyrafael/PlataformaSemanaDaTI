import { supabase } from './supabase'
import { parseQRData } from './utils'

export interface AttendanceResult {
  success: boolean
  message: string
  data?: {
    aluno: {
      id: string
      nome: string
      matricula: string
    }
    atividade: {
      id: string
      nome: string
      sala: string
      horario_inicio: string
      horario_fim: string
    }
    presenca_id?: string
  }
  error?: string
}

export class AttendanceService {
  // Registrar presença via QR Code
  static async registerAttendanceByQR(
    qrData: string, 
    voluntarioId?: string
  ): Promise<AttendanceResult> {
    try {
      // Parse dos dados do QR Code
      const parsedData = parseQRData(qrData)
      if (!parsedData) {
        return {
          success: false,
          message: 'QR Code inválido',
          error: 'Formato de QR Code não reconhecido'
        }
      }

      const { matricula, atividadeId } = parsedData

      return await this.registerAttendanceByMatricula(matricula, atividadeId, voluntarioId)
    } catch (error) {
      console.error('Erro ao registrar presença via QR:', error)
      return {
        success: false,
        message: 'Erro interno do sistema',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      }
    }
  }

  // Registrar presença via matrícula manual
  static async registerAttendanceByMatricula(
    matricula: string, 
    atividadeId: string, 
    voluntarioId?: string
  ): Promise<AttendanceResult> {
    try {
      // Buscar aluno pela matrícula
      const { data: aluno, error: alunoError } = await supabase
        .from('alunos')
        .select('id, nome, matricula')
        .eq('matricula', matricula)
        .single()

      if (alunoError || !aluno) {
        return {
          success: false,
          message: 'Aluno não encontrado',
          error: 'Matrícula não cadastrada no sistema'
        }
      }

      // Buscar atividade
      const { data: atividade, error: atividadeError } = await supabase
        .from('atividades')
        .select('id, nome, sala, horario_inicio, horario_fim, dia, turno')
        .eq('id', atividadeId)
        .single()

      if (atividadeError || !atividade) {
        return {
          success: false,
          message: 'Atividade não encontrada',
          error: 'ID da atividade inválido'
        }
      }

      // Verificar se o aluno está inscrito na atividade
      const { data: inscricao, error: inscricaoError } = await supabase
        .from('inscricoes')
        .select('id')
        .eq('aluno_id', aluno.id)
        .eq('atividade_id', atividadeId)
        .single()

      if (inscricaoError || !inscricao) {
        return {
          success: false,
          message: 'Aluno não inscrito nesta atividade',
          error: 'O aluno não possui inscrição válida para esta atividade'
        }
      }

      // Verificar se já existe presença registrada
      const { data: presencaExistente } = await supabase
        .from('presencas')
        .select('id')
        .eq('aluno_id', aluno.id)
        .eq('atividade_id', atividadeId)
        .single()

      if (presencaExistente) {
        return {
          success: false,
          message: 'Presença já registrada',
          error: 'Este aluno já tem presença confirmada nesta atividade'
        }
      }

      // Validar horário da atividade (opcional - pode ser removido se não necessário)
      const isAtividadeTime = this.isActivityTime(atividade)
      if (!isAtividadeTime.valid) {
        return {
          success: false,
          message: isAtividadeTime.message,
          error: 'Registro de presença fora do horário permitido'
        }
      }

      // Registrar presença
      const { data: presenca, error: presencaError } = await supabase
        .from('presencas')
        .insert([{
          aluno_id: aluno.id,
          atividade_id: atividadeId,
          voluntario_id: voluntarioId,
          data_presenca: new Date().toISOString()
        }])
        .select('id')
        .single()

      if (presencaError) {
        console.error('Erro ao inserir presença:', presencaError)
        return {
          success: false,
          message: 'Erro ao registrar presença',
          error: presencaError.message
        }
      }

      return {
        success: true,
        message: 'Presença registrada com sucesso!',
        data: {
          aluno,
          atividade,
          presenca_id: presenca.id
        }
      }
    } catch (error) {
      console.error('Erro ao registrar presença:', error)
      return {
        success: false,
        message: 'Erro interno do sistema',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      }
    }
  }

  // Buscar atividades do aluno via matrícula
  static async getStudentActivities(matricula: string) {
    try {
      const { data: aluno, error: alunoError } = await supabase
        .from('alunos')
        .select('id, nome, matricula, curso')
        .eq('matricula', matricula)
        .single()

      if (alunoError || !aluno) {
        return {
          success: false,
          message: 'Aluno não encontrado',
          data: null
        }
      }

      const { data: inscricoes, error: inscricoesError } = await supabase
        .from('inscricoes')
        .select(`
          id,
          atividades (
            id,
            nome,
            sala,
            horario_inicio,
            horario_fim,
            dia,
            turno
          )
        `)
        .eq('aluno_id', aluno.id)

      if (inscricoesError) {
        throw inscricoesError
      }

      // Verificar quais atividades já têm presença registrada
      const atividadesComPresenca = await Promise.all(
        (inscricoes || []).map(async (inscricao) => {
          const { data: presenca } = await supabase
            .from('presencas')
            .select('id, data_presenca')
            .eq('aluno_id', aluno.id)
            .eq('atividade_id', inscricao.atividades.id)
            .single()

          return {
            ...inscricao.atividades,
            inscricao_id: inscricao.id,
            presenca: presenca ? {
              id: presenca.id,
              data_presenca: presenca.data_presenca
            } : null
          }
        })
      )

      return {
        success: true,
        message: 'Atividades encontradas',
        data: {
          aluno,
          atividades: atividadesComPresenca
        }
      }
    } catch (error) {
      console.error('Erro ao buscar atividades do aluno:', error)
      return {
        success: false,
        message: 'Erro ao buscar atividades',
        data: null
      }
    }
  }

  // Verificar se está no horário da atividade (com tolerância)
  private static isActivityTime(atividade: any): { valid: boolean; message: string } {
    const now = new Date()
    const currentTime = now.getHours() * 60 + now.getMinutes()
    
    const [inicioHora, inicioMin] = atividade.horario_inicio.split(':').map(Number)
    const [fimHora, fimMin] = atividade.horario_fim.split(':').map(Number)
    
    const inicioMinutos = inicioHora * 60 + inicioMin
    const fimMinutos = fimHora * 60 + fimMin
    
    // Tolerância de 30 minutos antes e 15 minutos depois
    const toleranciaAntes = 30
    const toleranciaDepois = 15
    
    const inicioComTolerancia = inicioMinutos - toleranciaAntes
    const fimComTolerancia = fimMinutos + toleranciaDepois
    
    if (currentTime < inicioComTolerancia) {
      const minutosRestantes = inicioComTolerancia - currentTime
      return {
        valid: false,
        message: `Atividade ainda não começou. Aguarde ${minutosRestantes} minutos.`
      }
    }
    
    if (currentTime > fimComTolerancia) {
      return {
        valid: false,
        message: 'Horário para registro de presença já expirou.'
      }
    }
    
    return {
      valid: true,
      message: 'Horário válido para registro'
    }
  }

  // Verificar se o voluntário pode registrar presença para a atividade
  static async canVolunteerRegisterAttendance(
    voluntarioId: string, 
    atividadeId: string
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('voluntario_atividades')
        .select('id')
        .eq('voluntario_id', voluntarioId)
        .eq('atividade_id', atividadeId)
        .single()

      return !error && !!data
    } catch (error) {
      console.error('Erro ao verificar permissão do voluntário:', error)
      return false
    }
  }

  // Listar presenças de uma atividade
  static async getActivityAttendances(atividadeId: string) {
    try {
      const { data, error } = await supabase
        .from('presencas')
        .select(`
          id,
          data_presenca,
          alunos (id, nome, matricula, curso),
          usuarios (nome)
        `)
        .eq('atividade_id', atividadeId)
        .order('data_presenca', { ascending: false })

      if (error) throw error

      return {
        success: true,
        data: data || []
      }
    } catch (error) {
      console.error('Erro ao buscar presenças:', error)
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      }
    }
  }

  // Remover presença (para correções)
  static async removeAttendance(presencaId: string, userId: string): Promise<AttendanceResult> {
    try {
      const { error } = await supabase
        .from('presencas')
        .delete()
        .eq('id', presencaId)

      if (error) throw error

      return {
        success: true,
        message: 'Presença removida com sucesso'
      }
    } catch (error) {
      console.error('Erro ao remover presença:', error)
      return {
        success: false,
        message: 'Erro ao remover presença',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      }
    }
  }
}
