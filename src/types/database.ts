export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string
          nome: string
          email: string
          senha: string
          tipo: 'admin' | 'voluntario'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nome: string
          email: string
          senha: string
          tipo: 'admin' | 'voluntario'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nome?: string
          email?: string
          senha?: string
          tipo?: 'admin' | 'voluntario'
          created_at?: string
          updated_at?: string
        }
      }
      atividades: {
        Row: {
          id: string
          nome: string
          descricao: string | null
          horario_inicio: string
          horario_fim: string
          sala: string
          dia: number
          turno: 'matutino' | 'noturno'
          professor_responsavel: string | null
          vagas_totais: number | null
          vagas_ocupadas: number
          ativo: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nome: string
          descricao?: string | null
          horario_inicio: string
          horario_fim: string
          sala: string
          dia: number
          turno: 'matutino' | 'noturno'
          professor_responsavel?: string | null
          vagas_totais?: number | null
          vagas_ocupadas?: number
          ativo?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nome?: string
          descricao?: string | null
          horario_inicio?: string
          horario_fim?: string
          sala?: string
          dia?: number
          turno?: 'matutino' | 'noturno'
          professor_responsavel?: string | null
          vagas_totais?: number | null
          vagas_ocupadas?: number
          ativo?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      alunos: {
        Row: {
          id: string
          matricula: string
          nome: string
          curso: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          matricula: string
          nome: string
          curso?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          matricula?: string
          nome?: string
          curso?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      inscricoes: {
        Row: {
          id: string
          aluno_id: string
          atividade_id: string
          created_at: string
        }
        Insert: {
          id?: string
          aluno_id: string
          atividade_id: string
          created_at?: string
        }
        Update: {
          id?: string
          aluno_id?: string
          atividade_id?: string
          created_at?: string
        }
      }
      presencas: {
        Row: {
          id: string
          aluno_id: string
          atividade_id: string
          voluntario_id: string | null
          data_presenca: string
          created_at: string
        }
        Insert: {
          id?: string
          aluno_id: string
          atividade_id: string
          voluntario_id?: string | null
          data_presenca?: string
          created_at?: string
        }
        Update: {
          id?: string
          aluno_id?: string
          atividade_id?: string
          voluntario_id?: string | null
          data_presenca?: string
          created_at?: string
        }
      }
      voluntario_atividades: {
        Row: {
          id: string
          voluntario_id: string
          atividade_id: string
          created_at: string
        }
        Insert: {
          id?: string
          voluntario_id: string
          atividade_id: string
          created_at?: string
        }
        Update: {
          id?: string
          voluntario_id?: string
          atividade_id?: string
          created_at?: string
        }
      }
      lista_espera: {
        Row: {
          id: string
          matricula: string
          nome: string
          email: string | null
          curso: string | null
          atividade_solicitada: string | null
          status: 'pendente' | 'aprovado' | 'rejeitado'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          matricula: string
          nome: string
          email?: string | null
          curso?: string | null
          atividade_solicitada?: string | null
          status?: 'pendente' | 'aprovado' | 'rejeitado'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          matricula?: string
          nome?: string
          email?: string | null
          curso?: string | null
          atividade_solicitada?: string | null
          status?: 'pendente' | 'aprovado' | 'rejeitado'
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Tipos auxiliares para facilitar o uso
export type Usuario = Database['public']['Tables']['usuarios']['Row']
export type Atividade = Database['public']['Tables']['atividades']['Row']
export type Aluno = Database['public']['Tables']['alunos']['Row']
export type Inscricao = Database['public']['Tables']['inscricoes']['Row']
export type Presenca = Database['public']['Tables']['presencas']['Row']
export type VoluntarioAtividade = Database['public']['Tables']['voluntario_atividades']['Row']
export type ListaEspera = Database['public']['Tables']['lista_espera']['Row']

// Tipos para insert/update
export type UsuarioInsert = Database['public']['Tables']['usuarios']['Insert']
export type AtividadeInsert = Database['public']['Tables']['atividades']['Insert']
export type AlunoInsert = Database['public']['Tables']['alunos']['Insert']
export type InscricaoInsert = Database['public']['Tables']['inscricoes']['Insert']
export type PresencaInsert = Database['public']['Tables']['presencas']['Insert']
export type VoluntarioAtividadeInsert = Database['public']['Tables']['voluntario_atividades']['Insert']
export type ListaEsperaInsert = Database['public']['Tables']['lista_espera']['Insert']
