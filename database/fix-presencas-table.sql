-- Verificar e corrigir tabela presencas
-- Executar este script para garantir que a tabela presencas existe com a estrutura correta

-- Criar tabela presencas se não existir
CREATE TABLE IF NOT EXISTS presencas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    aluno_ra VARCHAR(20) NOT NULL,
    aluno_nome VARCHAR(255) NOT NULL,
    atividade_id UUID NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
    data_presenca TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    registrado_por VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraint para evitar presença duplicada
    UNIQUE(aluno_ra, atividade_id)
);

-- Adicionar índices para performance
CREATE INDEX IF NOT EXISTS idx_presencas_atividade_id ON presencas(atividade_id);
CREATE INDEX IF NOT EXISTS idx_presencas_aluno_ra ON presencas(aluno_ra);
CREATE INDEX IF NOT EXISTS idx_presencas_data ON presencas(data_presenca);

-- Verificar se as colunas existem e adicionar se necessário
DO $$ 
BEGIN
    -- Verificar se coluna aluno_ra existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'presencas' AND column_name = 'aluno_ra') THEN
        ALTER TABLE presencas ADD COLUMN aluno_ra VARCHAR(20);
    END IF;

    -- Verificar se coluna aluno_nome existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'presencas' AND column_name = 'aluno_nome') THEN
        ALTER TABLE presencas ADD COLUMN aluno_nome VARCHAR(255);
    END IF;

    -- Verificar se coluna registrado_por existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'presencas' AND column_name = 'registrado_por') THEN
        ALTER TABLE presencas ADD COLUMN registrado_por VARCHAR(255);
    END IF;
END $$;

-- Verificar estrutura final
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'presencas' 
ORDER BY ordinal_position;
