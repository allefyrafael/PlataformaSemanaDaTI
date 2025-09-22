import { supabaseAdmin } from './supabase'

export interface CsvCountResult {
  success: boolean
  inscritosContados: number
  errors: string[]
}

/**
 * Função simples que apenas conta registros válidos do CSV e atualiza a coluna inscritos
 */
export async function countCsvAndUpdateInscritos(atividadeId: string, csvContent: string): Promise<CsvCountResult> {
  const result: CsvCountResult = {
    success: false,
    inscritosContados: 0,
    errors: []
  }

  try {
    console.log(`📊 Contando inscritos do CSV para atividade ${atividadeId}`)

    // Processar CSV
    const lines = csvContent.trim().split('\n')
    
    if (lines.length <= 1) {
      result.errors.push('CSV vazio ou apenas com cabeçalho')
      return result
    }

    // Pular o cabeçalho e contar linhas válidas
    const dataLines = lines.slice(1)
    let validCount = 0

    for (const line of dataLines) {
      if (!line.trim()) continue // Pular linhas vazias
      
      const columns = line.split(';')
      
      // Verificar se tem pelo menos as colunas necessárias (RA no índice 8)
      if (columns.length > 8) {
        const ra = columns[8]?.trim()
        if (ra && ra !== '') {
          validCount++
        }
      }
    }

    console.log(`📋 Registros válidos encontrados: ${validCount}`)

    // Atualizar diretamente a coluna inscritos na tabela atividades
    console.log(`💾 Atualizando coluna inscritos para ${validCount} na atividade ${atividadeId}`)
    
    const { error: updateError } = await supabaseAdmin
      .from('atividades')
      .update({ inscritos: validCount })
      .eq('id', atividadeId)

    if (updateError) {
      console.error('❌ Erro ao atualizar inscritos:', updateError)
      result.errors.push(`Erro ao atualizar inscritos: ${updateError.message}`)
      return result
    }

    console.log(`✅ Inscritos atualizados com sucesso: ${validCount}`)
    
    result.success = true
    result.inscritosContados = validCount

    return result

  } catch (error: any) {
    console.error('❌ Erro geral:', error)
    result.errors.push(`Erro geral: ${error.message}`)
    return result
  }
}
