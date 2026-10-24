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
-- anon e authenticated só existem no Supabase. Num Postgres comum um REVOKE
-- direto falharia e desfaria o arquivo inteiro (inclusive a coluna papel).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON configuracoes FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON configuracoes FROM authenticated;
  END IF;
END $$;
