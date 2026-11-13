-- Sessão da lixeira: ao ler o QR pessoal, a lixeira identifica a conta e abre uma
-- sessão; os itens reconhecidos depois entram nessa conta até a sessão acabar.
-- Idempotente: pode rodar mais de uma vez sem perder dados.

CREATE TABLE IF NOT EXISTS sessoes_lixeira (
  id                TEXT PRIMARY KEY,
  email_usuario     TEXT NOT NULL REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE,
  ecoponto_id       TEXT REFERENCES ecopontos(id) ON DELETE SET NULL,
  nonce             TEXT NOT NULL UNIQUE,  -- nonce do QR: cada QR abre uma única sessão
  status            TEXT NOT NULL DEFAULT 'ativa',
  data_criacao      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_expiracao    TIMESTAMPTZ NOT NULL,
  data_encerramento TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sessoes_usuario ON sessoes_lixeira (email_usuario, data_criacao DESC);

-- Descartes feitos dentro de uma sessão apontam para ela.
ALTER TABLE descartes ADD COLUMN IF NOT EXISTS sessao_id TEXT;
CREATE INDEX IF NOT EXISTS idx_descartes_sessao ON descartes (sessao_id) WHERE sessao_id IS NOT NULL;

-- Só o backend acessa (mesmo cuidado das outras tabelas internas).
ALTER TABLE sessoes_lixeira ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON sessoes_lixeira FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON sessoes_lixeira FROM authenticated;
  END IF;
END $$;
