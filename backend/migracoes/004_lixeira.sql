-- Lixeira inteligente: cada ecoponto tem uma chave de dispositivo (guardada só como
-- hash) e o descarte passa a contar quantas unidades a lixeira já reconheceu.
-- Idempotente: pode rodar mais de uma vez sem perder dados.

ALTER TABLE descartes ADD COLUMN IF NOT EXISTS qtd_reconhecida INT NOT NULL DEFAULT 0;

-- Tabela separada de ecopontos de propósito: ecopontos é lida pela API pública
-- (mapa), e esta guarda segredo. Mesmo cuidado da tabela configuracoes.
CREATE TABLE IF NOT EXISTS chaves_lixeira (
  ecoponto_id  TEXT PRIMARY KEY REFERENCES ecopontos(id) ON DELETE CASCADE,
  chave_hash   TEXT NOT NULL UNIQUE,
  data_criacao TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE chaves_lixeira ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON chaves_lixeira FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON chaves_lixeira FROM authenticated;
  END IF;
END $$;
