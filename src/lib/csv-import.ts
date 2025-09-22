import { supabaseAdmin } from '@/lib/supabase'

export interface CsvRow {
  ra: string
  nome: string
  curso: string
}

export interface ImportResult {
  success: boolean
  alunosInseridos: number
  inscricoesInseridas: number
  errors: string[]
}

/**
 * Importa um CSV de inscrições para as tabelas do banco de dados
 * @param atividadeId ID da atividade
 * @param csvContent Conteúdo do CSV
 * @returns Resultado da importação
 */
export async function importCsvToDatabase(
  atividadeId: string,
  csvContent: string
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    alunosInseridos: 0,
    inscricoesInseridas: 0,
    errors: []
  }

  try {
    // Parse do CSV
    const lines = csvContent.split('\n').filter(line => line.trim())
    const csvRows: CsvRow[] = []

    // Processar cada linha (pular cabeçalho)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (line) {
        const columns = line.split(';')
        if (columns.length > 24) {
          const ra = columns[8]?.trim()
          const nome = columns[24]?.trim()
          const curso = columns[17]?.trim()
          
          if (ra && nome) {
            csvRows.push({ ra, nome, curso: curso || '' })
          }
        }
      }
    }

    console.log(`Processando ${csvRows.length} registros para atividade ${atividadeId}`)

    // Processar alunos um por um para evitar conflitos
    const matriculas = csvRows.map(row => row.ra)
    const alunosProcessados = new Map<string, string>() // matricula -> id

    console.log(`Processando ${csvRows.length} alunos individualmente...`)

    for (const row of csvRows) {
      try {
        // Verificar se o aluno já existe
        const { data: alunoExistente, error: fetchError } = await supabaseAdmin
          .from('alunos')
          .select('id, matricula, nome, curso')
          .eq('matricula', row.ra)
          .single()

        if (fetchError && fetchError.code !== 'PGRST116') {
          console.error(`Erro ao buscar aluno ${row.ra}:`, fetchError)
          continue
        }

        if (alunoExistente) {
          // Aluno existe, atualizar dados se necessário
          const { data: alunoAtualizado, error: updateError } = await supabaseAdmin
            .from('alunos')
            .update({
              nome: row.nome,
              curso: row.curso || null
            })
            .eq('matricula', row.ra)
            .select('id, matricula')
            .single()

          if (updateError) {
            console.error(`Erro ao atualizar aluno ${row.ra}:`, updateError)
            continue
          }

          alunosProcessados.set(row.ra, alunoAtualizado.id)
          console.log(`Aluno ${row.ra} atualizado`)
        } else {
          // Aluno não existe, criar novo
          const { data: novoAluno, error: insertError } = await supabaseAdmin
            .from('alunos')
            .insert({
              matricula: row.ra,
              nome: row.nome,
              email: null,
              curso: row.curso || null
            })
            .select('id, matricula')
            .single()

          if (insertError) {
            console.error(`Erro ao inserir aluno ${row.ra}:`, insertError)
            continue
          }

          alunosProcessados.set(row.ra, novoAluno.id)
          console.log(`Aluno ${row.ra} criado`)
        }
      } catch (error) {
        console.error(`Erro ao processar aluno ${row.ra}:`, error)
        continue
      }
    }

    result.alunosInseridos = alunosProcessados.size
    console.log(`${result.alunosInseridos} alunos processados com sucesso`)

    // Preparar inscrições usando o mapa de alunos processados
    const inscricoesToInsert = csvRows
      .map(row => {
        const alunoId = alunosProcessados.get(row.ra)
        return alunoId ? {
          aluno_id: alunoId,
          atividade_id: atividadeId
        } : null
      })
      .filter(Boolean)

    console.log(`Preparando ${inscricoesToInsert.length} inscrições para atividade ${atividadeId}`)

    // Primeiro, vamos verificar quantas inscrições existem
    console.log(`🔍 Verificando inscrições existentes para atividade ${atividadeId}...`)
    const { data: existingInscricoes, error: checkError } = await supabaseAdmin
      .from('inscricoes')
      .select('id, aluno_id')
      .eq('atividade_id', atividadeId)

    if (checkError) {
      console.error('❌ Erro ao verificar inscrições existentes:', checkError)
      result.errors.push(`Erro ao verificar inscrições existentes: ${checkError.message}`)
      result.success = false
      return result
    }

    console.log(`📊 Encontradas ${existingInscricoes?.length || 0} inscrições existentes para atividade ${atividadeId}`)
    
    // Se há inscrições existentes, limpar todas
    if (existingInscricoes && existingInscricoes.length > 0) {
      console.log(`🗑️ Limpando ${existingInscricoes.length} inscrições existentes da atividade ${atividadeId}...`)
      
      const { error: deleteError, count: deletedCount } = await supabaseAdmin
        .from('inscricoes')
        .delete()
        .eq('atividade_id', atividadeId)

      if (deleteError) {
        console.error('❌ ERRO CRÍTICO ao limpar inscrições existentes:', deleteError)
        result.errors.push(`Erro crítico: Não foi possível limpar inscrições existentes: ${deleteError.message}`)
        result.success = false
        return result
      } else {
        console.log(`✅ ${deletedCount || 'contagem não disponível'} inscrições removidas da atividade ${atividadeId}`)
        
        // Verificar se realmente foram removidas
        const { data: remainingInscricoes, error: verifyError } = await supabaseAdmin
          .from('inscricoes')
          .select('id')
          .eq('atividade_id', atividadeId)

        if (verifyError) {
          console.warn('⚠️ Não foi possível verificar se as inscrições foram removidas:', verifyError)
        } else {
          const remaining = remainingInscricoes?.length || 0
          if (remaining > 0) {
            console.error(`❌ PROBLEMA: Ainda restam ${remaining} inscrições na tabela após delete!`)
            result.errors.push(`Erro crítico: ${remaining} inscrições não foram removidas`)
            result.success = false
            return result
          } else {
            console.log(`✅ Verificação confirmada: 0 inscrições restantes para atividade ${atividadeId}`)
          }
        }
      }
    } else {
      console.log(`✅ Nenhuma inscrição existente encontrada para atividade ${atividadeId}`)
    }

    // Inserir novas inscrições em lotes para evitar problemas
    const batchSize = 100
    let totalInseridas = 0

    for (let i = 0; i < inscricoesToInsert.length; i += batchSize) {
      const batch = inscricoesToInsert.slice(i, i + batchSize)
      const batchNumber = Math.floor(i/batchSize) + 1
      
      console.log(`📝 Inserindo lote ${batchNumber} com ${batch.length} inscrições (${i+1}-${i+batch.length})...`)
      
      const { data: inscricoesInserted, error: inscricoesError } = await supabaseAdmin
        .from('inscricoes')
        .insert(batch)
        .select('id')

      if (inscricoesError) {
        console.error(`❌ ERRO no lote ${batchNumber}:`, {
          code: inscricoesError.code,
          message: inscricoesError.message,
          details: inscricoesError.details,
          hint: inscricoesError.hint
        })
        result.errors.push(`Erro no lote ${batchNumber}: ${inscricoesError.message}`)
        
        // Se for erro de constraint unique, parar completamente
        if (inscricoesError.code === '23505') {
          console.error('🚨 Erro de chave duplicada detectado - parando todas as inserções')
          result.success = false
          return result
        }
        continue
      }

      const inserted = inscricoesInserted?.length || 0
      totalInseridas += inserted
      console.log(`✅ Lote ${batchNumber}: ${inserted} inscrições inseridas (total acumulado: ${totalInseridas})`)
    }

    result.inscricoesInseridas = totalInseridas
    result.success = true

    console.log(`${result.inscricoesInseridas} inscrições inseridas para atividade ${atividadeId}`)

    // Atualizar inscritos na tabela atividades
    console.log(`🔄 Atualizando inscritos na tabela atividades para atividade ${atividadeId}`)
    console.log(`📊 Valor que será salvo: ${totalInseridas} inscritos`)
    
    const { error: updateError } = await supabaseAdmin
      .from('atividades')
      .update({ inscritos: totalInseridas })
      .eq('id', atividadeId)

    console.log(`📝 Query executada: UPDATE atividades SET inscritos = ${totalInseridas} WHERE id = '${atividadeId}'`)

    if (updateError) {
      console.error('Erro ao atualizar inscritos:', updateError)
      result.errors.push(`Aviso: Não foi possível atualizar inscritos: ${updateError.message}`)
    } else {
      console.log(`✅ Inscritos atualizados para ${totalInseridas} na atividade ${atividadeId}`)
    }

    console.log('Resultado final:', {
      alunosProcessados: result.alunosInseridos,
      inscricoesInseridas: result.inscricoesInseridas,
      errors: result.errors
    })

    return result

  } catch (error) {
    result.errors.push(`Erro geral: ${error}`)
    return result
  }
}

/**
 * Busca um aluno por matrícula nas inscrições
 * @param matricula Matrícula do aluno
 * @returns Dados do aluno e suas atividades
 */
export async function buscarAlunoPorMatricula(matricula: string) {
  try {
    const matriculaUpper = matricula.toUpperCase()

    // Buscar aluno primeiro
    const { data: aluno, error: alunoError } = await supabaseAdmin
      .from('alunos')
      .select('id, matricula, nome, email, curso')
      .eq('matricula', matriculaUpper)
      .single()

    if (alunoError) {
      if (alunoError.code === 'PGRST116') {
        return null // Aluno não encontrado
      }
      throw alunoError
    }

    // Buscar inscrições do aluno
    const { data: inscricoes, error: inscricoesError } = await supabaseAdmin
      .from('inscricoes')
      .select(`
        id,
        atividade_id,
        data_inscricao,
        origem
      `)
      .eq('aluno_id', aluno.id)

    if (inscricoesError) {
      throw inscricoesError
    }

    // Buscar atividades das inscrições
    const atividadeIds = inscricoes?.map(i => i.atividade_id) || []
    let atividades = []
    
    if (atividadeIds.length > 0) {
      const { data: atividadesData, error: atividadesError } = await supabaseAdmin
        .from('atividades')
        .select('id, nome, descricao, sala, horario_inicio, horario_fim, dia, turno')
        .in('id', atividadeIds)

      if (atividadesError) {
        throw atividadesError
      }

      atividades = atividadesData || []
    }

    // Combinar dados
    const data = {
      ...aluno,
      inscricoes: inscricoes?.map(inscricao => ({
        ...inscricao,
        atividades: atividades.find(a => a.id === inscricao.atividade_id)
      })) || []
    }

    return data

  } catch (error) {
    console.error('Erro ao buscar aluno:', error)
    return null
  }
}