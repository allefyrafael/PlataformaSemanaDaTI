-- Limpar tabelas para recomeçar
-- Execute este script no Supabase SQL Editor

-- Limpar tabela de inscrições
DELETE FROM public.inscricoes;

-- Limpar tabela de alunos
DELETE FROM public.alunos;

-- Resetar sequências (opcional, mas recomendado)
ALTER SEQUENCE public.inscricoes_id_seq RESTART WITH 1;
ALTER SEQUENCE public.alunos_id_seq RESTART WITH 1;

-- Verificar se as tabelas estão vazias
SELECT 'inscricoes' as tabela, COUNT(*) as registros FROM public.inscricoes
UNION ALL
SELECT 'alunos' as tabela, COUNT(*) as registros FROM public.alunos;
