-- Script para adicionar colunas faltantes na tabela inscricoes

DO $$
BEGIN
    -- Adicionar coluna data_inscricao se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inscricoes' AND column_name = 'data_inscricao') THEN
        ALTER TABLE inscricoes ADD COLUMN data_inscricao TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE 'Coluna data_inscricao adicionada à tabela inscricoes.';
    ELSE
        RAISE NOTICE 'Coluna data_inscricao já existe na tabela inscricoes.';
    END IF;

    -- Adicionar coluna origem se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inscricoes' AND column_name = 'origem') THEN
        ALTER TABLE inscricoes ADD COLUMN origem VARCHAR(20) DEFAULT 'manual' CHECK (origem IN ('csv', 'manual', 'lista_espera'));
        RAISE NOTICE 'Coluna origem adicionada à tabela inscricoes.';
    ELSE
        RAISE NOTICE 'Coluna origem já existe na tabela inscricoes.';
    END IF;

    -- Verificar resultado final
    RAISE NOTICE 'Estrutura da tabela inscricoes atualizada com sucesso.';

END $$;
