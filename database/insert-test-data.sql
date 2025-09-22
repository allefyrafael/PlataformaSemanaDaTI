-- Script para inserir dados de teste
-- Execute este script no Supabase SQL Editor

-- 1. Inserir voluntários de teste (se não existirem)
INSERT INTO usuarios (nome, email, senha, tipo) VALUES 
('João Silva', 'joao@semanati.com', '$2b$10$rQJ0Ej7kX5Y8X9Z0X1X2X3X4X5X6X7X8X9X0X1X2X3X4X5X6X7X8X9', 'voluntario'),
('Maria Santos', 'maria@semanati.com', '$2b$10$rQJ0Ej7kX5Y8X9Z0X1X2X3X4X5X6X7X8X9X0X1X2X3X4X5X6X7X8X9', 'voluntario'),
('Pedro Costa', 'pedro@semanati.com', '$2b$10$rQJ0Ej7kX5Y8X9Z0X1X2X3X4X5X6X7X8X9X0X1X2X3X4X5X6X7X8X9', 'voluntario')
ON CONFLICT (email) DO NOTHING;

-- 2. Inserir atividades de teste (se não existirem)
INSERT INTO atividades (nome, horario_inicio, horario_fim, sala, dia, turno) VALUES 
('Workshop de React', '10:00', '12:00', 'A101', 1, 'matutino'),
('Palestra sobre IA', '14:00', '16:00', 'B202', 1, 'noturno'),
('Oficina de Python', '10:00', '12:00', 'C303', 2, 'matutino'),
('Tech Talk Mobile', '14:00', '16:00', 'D404', 2, 'noturno')
ON CONFLICT DO NOTHING;

-- 3. Criar algumas atribuições de teste
-- Primeiro, vamos pegar os IDs dos voluntários e atividades
WITH voluntarios AS (
    SELECT id FROM usuarios WHERE tipo = 'voluntario' LIMIT 3
),
atividades AS (
    SELECT id FROM atividades LIMIT 4
)
INSERT INTO voluntario_atividades (voluntario_id, atividade_id)
SELECT 
    v.id as voluntario_id,
    a.id as atividade_id
FROM voluntarios v
CROSS JOIN atividades a
ON CONFLICT (voluntario_id, atividade_id) DO NOTHING;

-- 4. Verificar os dados inseridos
SELECT 'Dados inseridos com sucesso!' as status;

-- 5. Verificar contadores finais
SELECT 'usuarios' as tabela, COUNT(*) as total FROM usuarios
UNION ALL
SELECT 'atividades' as tabela, COUNT(*) as total FROM atividades
UNION ALL
SELECT 'voluntario_atividades' as tabela, COUNT(*) as total FROM voluntario_atividades;
