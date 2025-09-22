-- Habilitar RLS (Row Level Security)
ALTER DATABASE postgres SET timezone TO 'America/Sao_Paulo';

-- Tabela de usuários (admin e voluntários)
CREATE TABLE usuarios (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL,
    tipo VARCHAR(20) CHECK (tipo IN ('admin', 'voluntario')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de atividades
CREATE TABLE atividades (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    horario_inicio TIME NOT NULL,
    horario_fim TIME NOT NULL,
    sala VARCHAR(100) NOT NULL,
    dia INTEGER CHECK (dia IN (1, 2)) NOT NULL,
    turno VARCHAR(20) CHECK (turno IN ('matutino', 'noturno')) NOT NULL,
    professor_responsavel VARCHAR(255),
    vagas_totais INTEGER DEFAULT 0,
    vagas_ocupadas INTEGER DEFAULT 0,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de alunos
CREATE TABLE alunos (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    matricula VARCHAR(50) UNIQUE NOT NULL,
    nome VARCHAR(255) NOT NULL,
    curso VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de inscrições
CREATE TABLE inscricoes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    aluno_id UUID REFERENCES alunos(id) ON DELETE CASCADE,
    atividade_id UUID REFERENCES atividades(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(aluno_id, atividade_id)
);

-- Tabela de presenças
CREATE TABLE presencas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    aluno_id UUID REFERENCES alunos(id) ON DELETE CASCADE,
    atividade_id UUID REFERENCES atividades(id) ON DELETE CASCADE,
    voluntario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    data_presenca TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(aluno_id, atividade_id)
);

-- Tabela de relacionamento voluntário-atividades
CREATE TABLE voluntario_atividades (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    voluntario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    atividade_id UUID REFERENCES atividades(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(voluntario_id, atividade_id)
);

-- Tabela de lista de espera
CREATE TABLE lista_espera (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    matricula VARCHAR(50) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    curso VARCHAR(255),
    atividade_solicitada VARCHAR(255),
    status VARCHAR(20) CHECK (status IN ('pendente', 'aprovado', 'rejeitado')) DEFAULT 'pendente',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX idx_alunos_matricula ON alunos(matricula);
CREATE INDEX idx_inscricoes_aluno_id ON inscricoes(aluno_id);
CREATE INDEX idx_inscricoes_atividade_id ON inscricoes(atividade_id);
CREATE INDEX idx_presencas_aluno_id ON presencas(aluno_id);
CREATE INDEX idx_presencas_atividade_id ON presencas(atividade_id);
CREATE INDEX idx_presencas_data ON presencas(data_presenca);
CREATE INDEX idx_atividades_dia_turno ON atividades(dia, turno);
CREATE INDEX idx_lista_espera_status ON lista_espera(status);

-- Funções para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_atividades_updated_at BEFORE UPDATE ON atividades FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_alunos_updated_at BEFORE UPDATE ON alunos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_lista_espera_updated_at BEFORE UPDATE ON lista_espera FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para atualizar vagas ocupadas automaticamente
CREATE OR REPLACE FUNCTION update_vagas_ocupadas()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE atividades 
        SET vagas_ocupadas = (
            SELECT COUNT(*) 
            FROM inscricoes 
            WHERE atividade_id = NEW.atividade_id
        )
        WHERE id = NEW.atividade_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE atividades 
        SET vagas_ocupadas = (
            SELECT COUNT(*) 
            FROM inscricoes 
            WHERE atividade_id = OLD.atividade_id
        )
        WHERE id = OLD.atividade_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar vagas ocupadas
CREATE TRIGGER trigger_update_vagas_ocupadas
    AFTER INSERT OR DELETE ON inscricoes
    FOR EACH ROW EXECUTE FUNCTION update_vagas_ocupadas();

-- Habilitar RLS nas tabelas
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE atividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE inscricoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE presencas ENABLE ROW LEVEL SECURITY;
ALTER TABLE voluntario_atividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE lista_espera ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para tabelas públicas (permitir leitura para usuários autenticados)
CREATE POLICY "Usuarios podem ler atividades" ON atividades FOR SELECT USING (true);
CREATE POLICY "Usuarios podem ler alunos" ON alunos FOR SELECT USING (true);
CREATE POLICY "Usuarios podem ler inscricoes" ON inscricoes FOR SELECT USING (true);

-- Políticas para admins (acesso total)
CREATE POLICY "Admins acesso total usuarios" ON usuarios FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total atividades" ON atividades FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total alunos" ON alunos FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total inscricoes" ON inscricoes FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total presencas" ON presencas FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total voluntario_atividades" ON voluntario_atividades FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');
CREATE POLICY "Admins acesso total lista_espera" ON lista_espera FOR ALL USING (auth.jwt() ->> 'tipo' = 'admin');

-- Políticas para voluntários
CREATE POLICY "Voluntarios podem ler suas atividades" ON voluntario_atividades FOR SELECT USING (voluntario_id::text = auth.jwt() ->> 'user_id');
CREATE POLICY "Voluntarios podem registrar presenca" ON presencas FOR INSERT WITH CHECK (voluntario_id::text = auth.jwt() ->> 'user_id');
CREATE POLICY "Voluntarios podem ler presencas das suas atividades" ON presencas FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM voluntario_atividades 
        WHERE voluntario_id::text = auth.jwt() ->> 'user_id' 
        AND atividade_id = presencas.atividade_id
    )
);

-- Políticas para lista de espera (inserção pública)
CREATE POLICY "Permitir inserção na lista de espera" ON lista_espera FOR INSERT WITH CHECK (true);

-- Criar bucket para arquivos CSV no Storage
INSERT INTO storage.buckets (id, name, public) VALUES ('csv-files', 'csv-files', true);

-- Políticas para o bucket de CSV (mais permissivas para funcionar com service role)
CREATE POLICY "Permitir upload de CSV" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'csv-files');
CREATE POLICY "Permitir leitura de CSV" ON storage.objects FOR SELECT USING (bucket_id = 'csv-files');
CREATE POLICY "Permitir atualização de CSV" ON storage.objects FOR UPDATE USING (bucket_id = 'csv-files');
CREATE POLICY "Permitir exclusão de CSV" ON storage.objects FOR DELETE USING (bucket_id = 'csv-files');

-- Inserir usuário admin padrão (senha: admin123)
INSERT INTO usuarios (nome, email, senha, tipo) VALUES 
('Administrador', 'admin@semanati.com', '$2b$10$rQJ0Ej7kX5Y8X9Z0X1X2X3X4X5X6X7X8X9X0X1X2X3X4X5X6X7X8X9', 'admin');

-- Inserir algumas atividades de exemplo baseadas no CSV
INSERT INTO atividades (nome, horario_inicio, horario_fim, sala, dia, turno, professor_responsavel) VALUES
('BI na Prática: Transformando Dados em Decisões', '10:10', '12:00', 'B106', 1, 'matutino', 'ALEXANDRE SILVA DOS SANTOS'),
('Desenvolvendo soluções computacionais com o CBL', '10:10', '12:00', 'A202', 1, 'matutino', 'ANA CLAUDIA GUIMARAES SANTOS'),
('Tech Talk - Por que mais de 90% dos projetos de IA Generativa falham?', '10:10', '12:00', 'Auditório Bloco K', 1, 'matutino', 'André Juan, Malvezzi e Lucas Bitar'),
('Eco da Floresta', '10:10', '12:00', 'D101', 1, 'matutino', 'BEATRIZ CAMPOS SANTANA'),
('Controle de Acesso Inteligente com Arduino e RFID', '10:10', '12:00', 'M305', 1, 'matutino', 'CAIO VINICIUS SOUSA COSTA e MARIO KENJI FERNANDES NERY'),
('Primeiros passos em Análise de Dados', '10:10', '12:00', 'C101', 1, 'matutino', 'DIEGO DIAS RODRIGUES'),
('ABERTURA - Clean Code em Tempos de IA', '10:00', '12:00', 'Auditório Central', 1, 'matutino', 'Douglas Siviotti e Marcele Bona Alvim'),
('Lógica de Programação', '10:10', '12:00', 'M111', 1, 'matutino', 'FABIANO OLIVEIRA DE CARVALHO'),
('Como entrar no mercado de trabalho', '10:10', '12:00', 'K001', 1, 'matutino', 'FERNANDO DE ALBUQUERQUE GUIMARAES'),
('Git like a Pro (git, VSCode, ssh)', '10:10', '12:00', 'M107', 1, 'matutino', 'JEFFERSON SALOMAO RODRIGUES');

COMMENT ON TABLE usuarios IS 'Tabela de usuários do sistema (admins e voluntários)';
COMMENT ON TABLE atividades IS 'Tabela de atividades da Semana da TI';
COMMENT ON TABLE alunos IS 'Tabela de alunos cadastrados';
COMMENT ON TABLE inscricoes IS 'Tabela de inscrições dos alunos nas atividades';
COMMENT ON TABLE presencas IS 'Tabela de controle de presença';
COMMENT ON TABLE voluntario_atividades IS 'Relacionamento entre voluntários e atividades';
COMMENT ON TABLE lista_espera IS 'Lista de espera para alunos não inscritos';
