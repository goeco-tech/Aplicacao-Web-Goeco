-- Histórico de descartes registrados pelos usuários na aba DESCARTE.
-- Idempotente: pode rodar mais de uma vez sem perder dados.
-- Aplicar: node backend/scripts/aplicar-migracao.js backend/migracoes/002_descartes.sql

CREATE TABLE IF NOT EXISTS descartes (
  id             TEXT          NOT NULL PRIMARY KEY,
  email_usuario  TEXT          NOT NULL REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE,
  codigo_item    TEXT          NOT NULL,
  item           TEXT          NOT NULL,
  categoria      TEXT          NOT NULL,
  quantidade     INT           NOT NULL DEFAULT 1,
  peso_kg        DECIMAL(10,2) NOT NULL DEFAULT 0,
  pontos         INT           NOT NULL DEFAULT 0,
  co2_evitado_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
  ecoponto_id    TEXT,
  nome_ecoponto  TEXT,
  data_criacao   TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_descartes_usuario ON descartes (email_usuario, data_criacao DESC);

-- Mesmo cuidado da tabela configuracoes: só o backend acessa.
ALTER TABLE descartes ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON descartes FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON descartes FROM authenticated;
  END IF;
END $$;
