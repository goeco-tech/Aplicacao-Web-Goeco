-- Papel de administrador + tabela de configurações (chave do assistente de IA).
-- Idempotente: pode rodar mais de uma vez sem perder dados.
-- Aplicar: node backend/scripts/aplicar-migracao.js backend/migracoes/001_admin.sql

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS papel TEXT NOT NULL DEFAULT 'usuario';

CREATE TABLE IF NOT EXISTS configuracoes (
  chave            TEXT PRIMARY KEY,
  valor            TEXT NOT NULL,
  data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A tabela guarda a chave da IA: ninguém além do backend (role postgres) lê.
-- RLS ligado sem políticas + sem permissão para os papéis da Data API do Supabase.
ALTER TABLE configuracoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON configuracoes FROM anon, authenticated;
