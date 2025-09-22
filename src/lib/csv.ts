import { supabase, supabaseAdmin } from './supabase'

export interface CSVParseResult {
  success: boolean
  data?: any[]
  error?: string
  processed?: number
  duplicates?: number
}

export interface StudentFromCSV {
  matricula: string
  nome: string
  curso?: string
}

export class CSVService {
  // Parse CSV seguindo o formato do exemplo (RA na coluna 8, Nome na coluna 24)
  static parseStudentsCSV(csvContent: string): CSVParseResult {
    try {
      const lines = csvContent.split('\n')
      const students: StudentFromCSV[] = []
      const duplicates = new Set<string>()
      
      // Pular header (primeira linha)
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim()
        if (!line) continue

        const columns = line.split(';')
        
        // Verificar se temos colunas suficientes
        if (columns.length < 25) continue

        const matricula = columns[8]?.trim() // RA na coluna 8
        const nome = columns[24]?.trim() // Nome na coluna 24
        const curso = columns[17]?.trim() // Curso na coluna 17

        if (!matricula || !nome) continue

        // Verificar duplicatas
        if (duplicates.has(matricula)) {
          continue
        }
        duplicates.add(matricula)

        students.push({
          matricula,
          nome,
          curso: curso || undefined
        })
      }

      return {
        success: true,
        data: students,
        processed: students.length
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao processar CSV'
      }
    }
  }

  // Importar alunos para o banco de dados
  static async importStudents(students: StudentFromCSV[]): Promise<CSVParseResult> {
    try {
      const results = {
        processed: 0,
        duplicates: 0
      }

      for (const student of students) {
        try {
          // Verificar se o aluno já existe
          const { data: existing } = await supabase
            .from('alunos')
            .select('id')
            .eq('matricula', student.matricula)
            .single()

          if (existing) {
            results.duplicates++
            continue
          }

          // Inserir novo aluno
          const { error } = await supabase
            .from('alunos')
            .insert([{
              matricula: student.matricula,
              nome: student.nome,
              curso: student.curso
            }])

          if (error) {
            console.error('Erro ao inserir aluno:', error)
            continue
          }

          results.processed++
        } catch (error) {
          console.error('Erro ao processar aluno:', student.matricula, error)
        }
      }

      return {
        success: true,
        processed: results.processed,
        duplicates: results.duplicates
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao importar alunos'
      }
    }
  }

  // Importar inscrições de uma atividade
  static async importActivityEnrollments(
    atividadeId: string, 
    students: StudentFromCSV[]
  ): Promise<CSVParseResult> {
    try {
      const results = {
        processed: 0,
        duplicates: 0
      }

      for (const student of students) {
        try {
          // Primeiro, garantir que o aluno existe
          let { data: aluno } = await supabase
            .from('alunos')
            .select('id')
            .eq('matricula', student.matricula)
            .single()

          // Se não existe, criar o aluno
          if (!aluno) {
            const { data: newAluno, error: alunoError } = await supabase
              .from('alunos')
              .insert([{
                matricula: student.matricula,
                nome: student.nome,
                curso: student.curso
              }])
              .select('id')
              .single()

            if (alunoError || !newAluno) {
              console.error('Erro ao criar aluno:', alunoError)
              continue
            }
            aluno = newAluno
          }

          // Verificar se já está inscrito
          const { data: existing } = await supabase
            .from('inscricoes')
            .select('id')
            .eq('aluno_id', aluno.id)
            .eq('atividade_id', atividadeId)
            .single()

          if (existing) {
            results.duplicates++
            continue
          }

          // Criar inscrição
          const { error } = await supabase
            .from('inscricoes')
            .insert([{
              aluno_id: aluno.id,
              atividade_id: atividadeId
            }])

          if (error) {
            console.error('Erro ao criar inscrição:', error)
            continue
          }

          results.processed++
        } catch (error) {
          console.error('Erro ao processar inscrição:', student.matricula, error)
        }
      }

      return {
        success: true,
        processed: results.processed,
        duplicates: results.duplicates
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao importar inscrições'
      }
    }
  }

  // Upload de arquivo CSV para o Supabase Storage
  static async uploadCSVFile(
    atividadeId: string, 
    file: File
  ): Promise<{ success: boolean; path?: string; error?: string }> {
    try {
      const fileName = `atividade-${atividadeId}/inscricoes-${Date.now()}.csv`
      
      const { data, error } = await supabase.storage
        .from('csv-files')
        .upload(fileName, file, {
          contentType: 'text/csv',
          upsert: true
        })

      if (error) {
        throw error
      }

      return {
        success: true,
        path: data.path
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao fazer upload do arquivo'
      }
    }
  }

  // Exportar dados para CSV
  static exportStudentsToCSV(students: any[]): string {
    const headers = ['Matrícula', 'Nome', 'Curso', 'Data de Cadastro']
    const rows = students.map(student => [
      student.matricula,
      student.nome,
      student.curso || '',
      new Date(student.created_at).toLocaleDateString('pt-BR')
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(';'))
      .join('\n')

    return csvContent
  }

  static exportEnrollmentsToCSV(enrollments: any[]): string {
    const headers = [
      'Matrícula', 
      'Nome do Aluno', 
      'Atividade', 
      'Sala', 
      'Horário', 
      'Data de Inscrição',
      'Presente'
    ]
    
    const rows = enrollments.map(enrollment => [
      enrollment.alunos?.matricula || '',
      enrollment.alunos?.nome || '',
      enrollment.atividades?.nome || '',
      enrollment.atividades?.sala || '',
      `${enrollment.atividades?.horario_inicio} - ${enrollment.atividades?.horario_fim}`,
      new Date(enrollment.created_at).toLocaleDateString('pt-BR'),
      enrollment.presente ? 'Sim' : 'Não'
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(';'))
      .join('\n')

    return csvContent
  }

  static exportPresencesToCSV(presencas: any[]): string {
    const headers = [
      'Matrícula',
      'Nome do Aluno',
      'Atividade',
      'Sala',
      'Horário da Atividade',
      'Data/Hora da Presença',
      'Voluntário Responsável'
    ]

    const rows = presencas.map(presenca => [
      presenca.alunos?.matricula || '',
      presenca.alunos?.nome || '',
      presenca.atividades?.nome || '',
      presenca.atividades?.sala || '',
      `${presenca.atividades?.horario_inicio} - ${presenca.atividades?.horario_fim}`,
      new Date(presenca.data_presenca).toLocaleString('pt-BR'),
      presenca.usuarios?.nome || 'Sistema'
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(';'))
      .join('\n')

    return csvContent
  }

  // Download de arquivo CSV
  static downloadCSV(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  // Validar formato do CSV
  static validateCSVFormat(csvContent: string): { valid: boolean; error?: string } {
    try {
      const lines = csvContent.split('\n')
      
      if (lines.length < 2) {
        return { valid: false, error: 'CSV deve ter pelo menos 2 linhas (header + dados)' }
      }

      // Verificar se tem pelo menos 25 colunas (conforme o formato esperado)
      const firstDataLine = lines[1].split(';')
      if (firstDataLine.length < 25) {
        return { 
          valid: false, 
          error: 'CSV deve ter pelo menos 25 colunas. Verifique se está usando o formato correto.' 
        }
      }

      return { valid: true }
    } catch (error) {
      return { 
        valid: false, 
        error: 'Erro ao validar formato do CSV' 
      }
    }
  }
}
