-- Confirmação de descartes por QR Code: o descarte nasce 'pendente' com um código
-- único e só vira 'confirmado' (e gera pontos) quando um admin lê o QR no ecoponto.
-- Linhas anteriores a esta migração já valiam pontos, então ficam 'confirmado'.
-- Idempotente: pode rodar mais de uma vez sem perder dados.

ALTER TABLE descartes ADD COLUMN IF NOT EXISTS status           TEXT NOT NULL DEFAULT 'confirmado';
ALTER TABLE descartes ADD COLUMN IF NOT EXISTS codigo           TEXT;
ALTER TABLE descartes ADD COLUMN IF NOT EXISTS data_confirmacao TIMESTAMPTZ;
ALTER TABLE descartes ADD COLUMN IF NOT EXISTS confirmado_por   TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_descartes_codigo ON descartes (codigo) WHERE codigo IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_descartes_status ON descartes (email_usuario, status);
