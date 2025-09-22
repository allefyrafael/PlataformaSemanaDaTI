-- Script para adicionar a coluna professor_responsavel se ela não existir
-- Execute este script no Supabase SQL Editor

-- Verificar se a coluna existe e adicionar se necessário
DO $$ 
BEGIN
    -- Verificar se a coluna professor_responsavel existe
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'atividades' 
        AND column_name = 'professor_responsavel'
        AND table_schema = 'public'
    ) THEN
        -- Adicionar a coluna professor_responsavel
        ALTER TABLE atividades 
        ADD COLUMN professor_responsavel VARCHAR(255);
        
        RAISE NOTICE 'Coluna professor_responsavel adicionada à tabela atividades';
    ELSE
        RAISE NOTICE 'Coluna professor_responsavel já existe na tabela atividades';
    END IF;
END $$;

-- Atualizar algumas atividades com dados de exemplo
UPDATE atividades 
SET professor_responsavel = 'Professor Responsável' 
WHERE professor_responsavel IS NULL 
AND id IN (
    SELECT id FROM atividades LIMIT 5
);

-- Verificar se a coluna foi criada corretamente
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'atividades' 
AND table_schema = 'public'
ORDER BY ordinal_position;
