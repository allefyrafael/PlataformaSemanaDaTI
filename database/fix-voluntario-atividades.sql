-- Script para verificar e corrigir a tabela voluntario_atividades
-- Execute este script no Supabase SQL Editor

-- 1. Verificar se a tabela existe e sua estrutura
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'voluntario_atividades' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Verificar se a coluna created_at existe
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'voluntario_atividades' 
        AND column_name = 'created_at'
        AND table_schema = 'public'
    ) THEN
        -- Adicionar a coluna created_at se não existir
        ALTER TABLE voluntario_atividades 
        ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        
        RAISE NOTICE 'Coluna created_at adicionada à tabela voluntario_atividades';
    ELSE
        RAISE NOTICE 'Coluna created_at já existe na tabela voluntario_atividades';
    END IF;
END $$;

-- 3. Verificar se existem dados nas tabelas
SELECT 'usuarios' as tabela, COUNT(*) as total FROM usuarios
UNION ALL
SELECT 'atividades' as tabela, COUNT(*) as total FROM atividades
UNION ALL
SELECT 'voluntario_atividades' as tabela, COUNT(*) as total FROM voluntario_atividades;

-- 4. Verificar usuários do tipo voluntario
SELECT id, nome, email, tipo, created_at 
FROM usuarios 
WHERE tipo = 'voluntario'
ORDER BY created_at DESC;

-- 5. Verificar atividades
SELECT id, nome, dia, turno, sala, horario_inicio, horario_fim
FROM atividades 
ORDER BY dia, turno, horario_inicio
LIMIT 10;

-- 6. Verificar atribuições existentes
SELECT 
    va.id,
    va.voluntario_id,
    va.atividade_id,
    u.nome as voluntario_nome,
    a.nome as atividade_nome
FROM voluntario_atividades va
LEFT JOIN usuarios u ON va.voluntario_id = u.id
LEFT JOIN atividades a ON va.atividade_id = a.id
ORDER BY va.id;
