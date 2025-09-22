-- Script para inserir dados de teste na tabela voluntario_atividades
-- Este script garante que há dados para testar o carregamento de atividades do voluntário

-- Primeiro, verificar se existem voluntários
DO $$
DECLARE
    voluntario_id_val UUID;
    atividade_id_1 UUID;
    atividade_id_2 UUID;
    atividade_id_3 UUID;
    atividade_id_4 UUID;
    atividade_id_5 UUID;
    atividade_id_6 UUID;
    atividade_id_7 UUID;
    atividade_id_8 UUID;
BEGIN
    -- Buscar o ID do voluntário de teste
    SELECT id INTO voluntario_id_val FROM usuarios WHERE email = 'voluntario@semanati.com' LIMIT 1;
    
    IF voluntario_id_val IS NULL THEN
        RAISE NOTICE 'Voluntário de teste não encontrado. Criando...';
        
        -- Criar voluntário de teste se não existir
        INSERT INTO usuarios (nome, email, senha, tipo)
        VALUES (
            'Voluntário Teste',
            'voluntario@semanati.com',
            '$2b$10$rQJ0Ej7kX5Y8X9Z0X1X2X3X4X5X6X7X8X9X0X1X2X3X4X5X6X7X8X9',
            'voluntario'
        )
        RETURNING id INTO voluntario_id_val;
        
        RAISE NOTICE 'Voluntário criado com ID: %', voluntario_id_val;
    ELSE
        RAISE NOTICE 'Voluntário encontrado com ID: %', voluntario_id_val;
    END IF;

    -- Buscar algumas atividades existentes
    SELECT id INTO atividade_id_1 FROM atividades WHERE nome LIKE '%Clean Code%' LIMIT 1;
    SELECT id INTO atividade_id_2 FROM atividades WHERE nome LIKE '%Oficina de desenvolvimento%' LIMIT 1;
    SELECT id INTO atividade_id_3 FROM atividades WHERE nome LIKE '%PostgreSQL%' LIMIT 1;
    SELECT id INTO atividade_id_4 FROM atividades WHERE nome LIKE '%Git like a Pro%' LIMIT 1;
    SELECT id INTO atividade_id_5 FROM atividades WHERE nome LIKE '%BI na Prática%' LIMIT 1;
    SELECT id INTO atividade_id_6 FROM atividades WHERE nome LIKE '%Eco da Floresta%' LIMIT 1;
    SELECT id INTO atividade_id_7 FROM atividades WHERE nome LIKE '%Lógica de Programação%' LIMIT 1;
    SELECT id INTO atividade_id_8 FROM atividades WHERE nome LIKE '%Análise de Dados%' LIMIT 1;

    -- Inserir atribuições se não existirem
    IF atividade_id_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_1) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_1);
        RAISE NOTICE 'Atribuição 1 criada: %', atividade_id_1;
    END IF;

    IF atividade_id_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_2) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_2);
        RAISE NOTICE 'Atribuição 2 criada: %', atividade_id_2;
    END IF;

    IF atividade_id_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_3) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_3);
        RAISE NOTICE 'Atribuição 3 criada: %', atividade_id_3;
    END IF;

    IF atividade_id_4 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_4) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_4);
        RAISE NOTICE 'Atribuição 4 criada: %', atividade_id_4;
    END IF;

    IF atividade_id_5 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_5) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_5);
        RAISE NOTICE 'Atribuição 5 criada: %', atividade_id_5;
    END IF;

    IF atividade_id_6 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_6) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_6);
        RAISE NOTICE 'Atribuição 6 criada: %', atividade_id_6;
    END IF;

    IF atividade_id_7 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_7) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_7);
        RAISE NOTICE 'Atribuição 7 criada: %', atividade_id_7;
    END IF;

    IF atividade_id_8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val AND atividade_id = atividade_id_8) THEN
        INSERT INTO voluntario_atividades (voluntario_id, atividade_id) VALUES (voluntario_id_val, atividade_id_8);
        RAISE NOTICE 'Atribuição 8 criada: %', atividade_id_8;
    END IF;

    -- Verificar resultado final
    RAISE NOTICE 'Total de atribuições para o voluntário: %', (
        SELECT COUNT(*) FROM voluntario_atividades WHERE voluntario_id = voluntario_id_val
    );

END $$;
