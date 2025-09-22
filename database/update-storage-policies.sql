-- Script para atualizar políticas de storage do Supabase
-- Execute este script no SQL Editor do Supabase

-- Remover políticas antigas
DROP POLICY IF EXISTS "Permitir upload de CSV para usuários autenticados" ON storage.objects;
DROP POLICY IF EXISTS "Permitir leitura de CSV" ON storage.objects;
DROP POLICY IF EXISTS "Permitir atualização de CSV para usuários autenticados" ON storage.objects;
DROP POLICY IF EXISTS "Permitir exclusão de CSV para admins" ON storage.objects;

-- Criar políticas mais permissivas
CREATE POLICY "Permitir upload de CSV" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'csv-files');
CREATE POLICY "Permitir leitura de CSV" ON storage.objects FOR SELECT USING (bucket_id = 'csv-files');
CREATE POLICY "Permitir atualização de CSV" ON storage.objects FOR UPDATE USING (bucket_id = 'csv-files');
CREATE POLICY "Permitir exclusão de CSV" ON storage.objects FOR DELETE USING (bucket_id = 'csv-files');

-- Verificar se o bucket existe
INSERT INTO storage.buckets (id, name, public) 
VALUES ('csv-files', 'csv-files', true)
ON CONFLICT (id) DO NOTHING;
