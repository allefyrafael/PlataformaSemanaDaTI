-- Script para criar/corrigir tabela presencas com coluna matricula
-- Executar este script para garantir que a tabela presencas tenha a estrutura correta

-- Dropar tabela se existir (para recriação limpa)
DROP TABLE IF EXISTS presencas CASCADE;

-- Criar tabela presencas com estrutura correta
CREATE TABLE presencas (
    id SERIAL PRIMARY KEY,
    matricula VARCHAR(50) NOT NULL,
    aluno_nome VARCHAR(255),
    atividade_id VARCHAR(50) NOT NULL,
    data_presenca TIMESTAMP DEFAULT NOW(),
    registrado_por VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Criar índice único para evitar presença duplicada
CREATE UNIQUE INDEX IF NOT EXISTS presencas_matricula_atividade_unique 
ON presencas(matricula, atividade_id);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_presencas_matricula ON presencas(matricula);
CREATE INDEX IF NOT EXISTS idx_presencas_atividade_id ON presencas(atividade_id);
CREATE INDEX IF NOT EXISTS idx_presencas_data ON presencas(data_presenca);

-- Verificar estrutura criada
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'presencas' 
ORDER BY ordinal_position;

-- Inserir um registro de teste
INSERT INTO presencas (matricula, aluno_nome, atividade_id, registrado_por) 
VALUES ('TEST12345', 'Aluno Teste', '82', 'Sistema');

-- Verificar se foi inserido
SELECT * FROM presencas WHERE matricula = 'TEST12345';

-- Remover registro de teste
DELETE FROM presencas WHERE matricula = 'TEST12345';
