# 🔧 Configuração do Sistema - Semana da TI

## ⚠️ Problema Identificado
O erro "supabaseUrl is required" ocorre porque as variáveis de ambiente não estão sendo carregadas corretamente.

## ✅ Solução Implementada
Atualizei o arquivo `src/lib/supabase.ts` para usar as chaves diretamente como fallback, mas **recomendo fortemente** criar o arquivo `.env.local` para maior segurança.

## 📋 Passos para Resolver

### 1. Criar arquivo `.env.local`
Crie um arquivo `.env.local` na raiz do projeto com o seguinte conteúdo:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://gnvcpadzfhedpgiecqjg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudmNwYWR6ZmhlZHBnaWVjcWpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0MjQ5NDgsImV4cCI6MjA3NDAwMDk0OH0.8amv5DCtnsRQ5XGugZCD7KgK1ko8FTgU1CxAzflzQxM
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudmNwYWR6ZmhlZHBnaWVjcWpnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODQyNDk0OCwiZXhwIjoyMDc0MDAwOTQ4fQ.HBdHaAJ113QDWp-8nN4xubHnIz4RUxeSTflBIG_EP3Q

# JWT Secret for sessions
JWT_SECRET=sua-chave-secreta-muito-forte-e-unica-para-producao

# Environment
NODE_ENV=development
```

### 2. Verificar Tabelas no Supabase
Com base na imagem que você compartilhou, vejo que as seguintes tabelas existem:
- ✅ `usuarios` - OK
- ✅ `atividades` - OK  
- ✅ `alunos` - OK
- ✅ `inscricoes` - OK
- ✅ `presencas` - OK
- ✅ `voluntario_atividades` - OK
- ✅ `lista_espera` - OK
- ⚠️ `logs_importacao` - Tabela extra (não estava no nosso esquema)
- ⚠️ `responsabilidades` - Tabela extra (não estava no nosso esquema)

### 3. Executar Script de Inicialização
Execute o script SQL em `database/init.sql` no Supabase para:
- Configurar RLS (Row Level Security)
- Criar triggers e funções
- Inserir usuário admin padrão
- Configurar políticas de segurança

### 4. Testar Conexão
1. Acesse: `http://localhost:3000/test-connection`
2. Clique em "Executar Testes"
3. Verifique se a conexão está funcionando

## 🔍 Verificação das Tabelas

### Tabela `usuarios` (✅ Confirmada)
```sql
-- Estrutura esperada:
id (int4) - Primary Key
nome (varchar) - Nome do usuário
email (varchar) - Email único
senha (varchar) - Hash bcrypt
tipo (varchar) - 'admin' ou 'voluntario'
```

### Dados Encontrados:
- ✅ Administrador (admin@semanati.com)
- ✅ João Silva (voluntário)
- ✅ Maria Santos (voluntário) 
- ✅ Pedro Costa (voluntário)

## 🚀 Próximos Passos

1. **Criar o arquivo `.env.local`** (obrigatório)
2. **Executar o script SQL** no Supabase
3. **Testar a conexão** em `/test-connection`
4. **Acessar o sistema** em `/` (página inicial)

## 🔒 Segurança

⚠️ **IMPORTANTE**: As chaves estão hardcoded temporariamente no código para resolver o erro imediatamente, mas você DEVE:

1. Criar o arquivo `.env.local` com as chaves
2. Remover as chaves hardcoded do código
3. Usar apenas variáveis de ambiente em produção

## 📞 Suporte

Se ainda houver problemas:
1. Verifique se o arquivo `.env.local` foi criado corretamente
2. Reinicie o servidor de desenvolvimento (`npm run dev`)
3. Acesse `/test-connection` para diagnosticar
4. Verifique os logs no console do navegador

---

**Status**: ✅ Configuração temporária implementada  
**Próximo**: Criar `.env.local` e testar conexão
