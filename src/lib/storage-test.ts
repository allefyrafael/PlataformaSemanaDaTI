import { supabaseAdmin } from './supabase'

export async function testStorageConnection() {
  try {
    console.log('Testando conexão com Supabase Storage...')
    
    // Testar listagem de buckets
    const { data: buckets, error: bucketsError } = await supabaseAdmin.storage.listBuckets()
    
    if (bucketsError) {
      console.error('Erro ao listar buckets:', bucketsError)
      return { success: false, error: bucketsError.message }
    }
    
    console.log('Buckets encontrados:', buckets)
    
    // Verificar se o bucket csv-files existe
    const csvBucket = buckets?.find(bucket => bucket.id === 'csv-files')
    
    if (!csvBucket) {
      console.log('Bucket csv-files não encontrado, criando...')
      
      const { data: newBucket, error: createError } = await supabaseAdmin.storage.createBucket('csv-files', {
        public: true,
        allowedMimeTypes: ['text/csv', 'application/csv'],
        fileSizeLimit: 10485760 // 10MB
      })
      
      if (createError) {
        console.error('Erro ao criar bucket:', createError)
        return { success: false, error: createError.message }
      }
      
      console.log('Bucket csv-files criado com sucesso')
    } else {
      console.log('Bucket csv-files já existe')
    }
    
    // Testar upload de arquivo de teste
    const testContent = 'RA;Nome\nUC123456;João Silva'
    const testFile = new Blob([testContent], { type: 'text/csv' })
    
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('csv-files')
      .upload('teste-conexao.csv', testFile)
    
    if (uploadError) {
      console.error('Erro ao fazer upload de teste:', uploadError)
      return { success: false, error: uploadError.message }
    }
    
    console.log('Upload de teste realizado com sucesso:', uploadData)
    
    // Limpar arquivo de teste
    await supabaseAdmin.storage
      .from('csv-files')
      .remove(['teste-conexao.csv'])
    
    console.log('Teste de conexão com storage concluído com sucesso!')
    return { success: true, message: 'Conexão com storage funcionando' }
    
  } catch (error) {
    console.error('Erro geral no teste de storage:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Erro desconhecido' }
  }
}
