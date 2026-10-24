-- ============================================================
-- GO-ECO — Banco de dados PostgreSQL (Supabase)
--
-- Gerado a partir de goeco_database.sql (MySQL). Roda no SQL Editor do
-- Supabase ou via backend/scripts/aplicar-schema.js.
--
-- ATENÇÃO: os DROP TABLE abaixo APAGAM os dados existentes. É proposital
-- (recria o schema do zero e reinsere os dados de exemplo). Se um dia houver
-- dados reais, remova o bloco de DROP antes de executar.
-- ============================================================

DROP TABLE IF EXISTS mensagens CASCADE;
DROP TABLE IF EXISTS notificacoes CASCADE;
DROP TABLE IF EXISTS comentarios CASCADE;
DROP TABLE IF EXISTS seguidores CASCADE;
DROP TABLE IF EXISTS publicacoes CASCADE;
DROP TABLE IF EXISTS produtos CASCADE;
DROP TABLE IF EXISTS conversas CASCADE;
DROP TABLE IF EXISTS recompensas CASCADE;
DROP TABLE IF EXISTS ecopontos CASCADE;
DROP TABLE IF EXISTS desafios CASCADE;
DROP TABLE IF EXISTS configuracoes CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- Mantém data_atualizacao em dia (no MySQL era ON UPDATE CURRENT_TIMESTAMP).
CREATE OR REPLACE FUNCTION atualizar_data_atualizacao() RETURNS trigger AS $$
BEGIN
  NEW.data_atualizacao = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE usuarios (
  id               TEXT      NOT NULL PRIMARY KEY,
  email            TEXT  NOT NULL UNIQUE,
  senha_hash       TEXT  NOT NULL,
  nome_completo    TEXT  NOT NULL,
  nome_exibicao    TEXT,
  bio              TEXT,
  url_avatar       TEXT,
  url_banner       TEXT,
  tipo_vendedor    TEXT   NOT NULL DEFAULT 'Pessoa Física',
  papel            TEXT   NOT NULL DEFAULT 'usuario',
  pontos           INT           NOT NULL DEFAULT 0,
  total_descartes  INT           NOT NULL DEFAULT 0,
  peso_total_kg    DECIMAL(10,2) NOT NULL DEFAULT 0,
  co2_evitado_kg   DECIMAL(10,2) NOT NULL DEFAULT 0,
  data_criacao     TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE publicacoes (
  id                TEXT      NOT NULL PRIMARY KEY,
  email_autor       TEXT  NOT NULL,
  nome_autor        TEXT,
  avatar_autor      TEXT,
  nivel_autor       TEXT,
  conteudo          TEXT          NOT NULL,
  url_imagem        TEXT,
  curtidas          JSONB        NOT NULL DEFAULT '[]'::jsonb,
  total_curtidas    INT           NOT NULL DEFAULT 0,
  total_comentarios INT           NOT NULL DEFAULT 0,
  peso_kg           DECIMAL(10,2),
  tipo_residuo      TEXT,
  nome_ecoponto     TEXT,
  conquista         TEXT,
  data_criacao      TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao  TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_publicacoes_autor FOREIGN KEY (email_autor)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE comentarios (
  id            TEXT     NOT NULL PRIMARY KEY,
  publicacao_id TEXT     NOT NULL,
  email_autor   TEXT NOT NULL,
  nome_autor    TEXT,
  conteudo      TEXT         NOT NULL,
  data_criacao  TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comentarios_publicacao FOREIGN KEY (publicacao_id)
    REFERENCES publicacoes(id) ON DELETE CASCADE,
  CONSTRAINT fk_comentarios_autor FOREIGN KEY (email_autor)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE desafios (
  id                TEXT     NOT NULL PRIMARY KEY,
  titulo            TEXT NOT NULL,
  descricao         TEXT,
  pontos_recompensa INT          NOT NULL DEFAULT 0,
  ativo             BOOLEAN      NOT NULL DEFAULT TRUE,
  data_criacao      TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ecopontos (
  id             TEXT      NOT NULL PRIMARY KEY,
  nome           TEXT  NOT NULL,
  endereco       TEXT,
  latitude       DECIMAL(10,7) NOT NULL,
  longitude      DECIMAL(10,7) NOT NULL,
  nivel_ocupacao INT           NOT NULL DEFAULT 0,
  ativo          BOOLEAN       NOT NULL DEFAULT TRUE,
  data_criacao   TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE seguidores (
  id             TEXT     NOT NULL PRIMARY KEY,
  email_seguidor TEXT NOT NULL,
  email_seguido  TEXT NOT NULL,
  data_criacao   TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_seguidor UNIQUE (email_seguidor, email_seguido),
  CONSTRAINT fk_seguidores_seguidor FOREIGN KEY (email_seguidor)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_seguidores_seguido FOREIGN KEY (email_seguido)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE conversas (
  id                   TEXT     NOT NULL PRIMARY KEY,
  participantes        JSONB        NOT NULL DEFAULT '[]'::jsonb,
  nomes_participantes  JSONB        NOT NULL DEFAULT '[]'::jsonb,
  ultima_mensagem      TEXT,
  data_ultima_mensagem TIMESTAMPTZ,
  e_grupo              BOOLEAN      NOT NULL DEFAULT FALSE,
  nome_grupo           TEXT,
  data_criacao         TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao     TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE mensagens (
  id              TEXT     NOT NULL PRIMARY KEY,
  conversa_id     TEXT     NOT NULL,
  email_remetente TEXT NOT NULL,
  nome_remetente  TEXT,
  conteudo        TEXT         NOT NULL,
  data_criacao    TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mensagens_conversa FOREIGN KEY (conversa_id)
    REFERENCES conversas(id) ON DELETE CASCADE,
  CONSTRAINT fk_mensagens_remetente FOREIGN KEY (email_remetente)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE notificacoes (
  id            TEXT     NOT NULL PRIMARY KEY,
  email_usuario TEXT NOT NULL,
  tipo          TEXT  NOT NULL,
  titulo        TEXT,
  mensagem      TEXT,
  lida          BOOLEAN      NOT NULL DEFAULT FALSE,
  de_usuario    TEXT,
  publicacao_id TEXT,
  data_criacao  TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notificacoes_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notificacoes_publicacao FOREIGN KEY (publicacao_id)
    REFERENCES publicacoes(id) ON DELETE CASCADE
);

CREATE TABLE produtos (
  id                 TEXT      NOT NULL PRIMARY KEY,
  titulo             TEXT  NOT NULL,
  descricao          TEXT,
  tipo_material      TEXT  NOT NULL DEFAULT 'Outros',
  quantidade         DECIMAL(10,2) NOT NULL DEFAULT 1,
  unidade            TEXT   NOT NULL DEFAULT 'kg',
  preco              DECIMAL(10,2) NOT NULL DEFAULT 0,
  localizacao        TEXT,
  url_imagem         TEXT,
  email_vendedor     TEXT  NOT NULL,
  nome_vendedor      TEXT,
  tipo_vendedor      TEXT   NOT NULL DEFAULT 'Pessoa Física',
  avaliacao_vendedor DECIMAL(3,2),
  verificado         BOOLEAN       NOT NULL DEFAULT FALSE,
  alta_procura       BOOLEAN       NOT NULL DEFAULT FALSE,
  status             TEXT   NOT NULL DEFAULT 'Disponível',
  data_criacao       TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao   TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_produtos_vendedor FOREIGN KEY (email_vendedor)
    REFERENCES usuarios(email) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE recompensas (
  id           TEXT     NOT NULL PRIMARY KEY,
  nome         TEXT NOT NULL,
  descricao    TEXT,
  custo_pontos INT          NOT NULL DEFAULT 0,
  disponivel   BOOLEAN      NOT NULL DEFAULT TRUE,
  data_criacao TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- DADOS DE EXEMPLO
--
-- Os ids são fixos (e não UUID() aleatório) para que reexecutar o
-- script não duplique nada.
--
-- Os valores de tipo_material, unidade, nivel_autor e tipo de notificação
-- precisam casar com as listas fixas do frontend — usar um valor fora
-- delas faz o filtro do marketplace zerar ou o selo de nível sumir.
-- ============================================================

-- Senha de todos: 123456
-- Pontos espalhados de propósito, para o ranking e o gráfico de níveis
-- terem mais de uma faixa. Proporções: ~40 pts e ~1,5 kg por descarte,
-- ~1,8 kg de CO2 evitado por kg descartado.
INSERT INTO usuarios
  (id, email, senha_hash, nome_completo, nome_exibicao, bio, tipo_vendedor,
   pontos, total_descartes, peso_total_kg, co2_evitado_kg, data_criacao)
VALUES
  ('a0000000-0000-4000-8000-000000000001', 'demo@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Usuário Demo', 'Usuário Demo',
   'Conta de demonstração da plataforma GO-ECO.', 'Pessoa Física',
   620, 15, 22.50, 40.50, NOW() - INTERVAL '8 months'),

  ('a0000000-0000-4000-8000-000000000002', 'ana.silva@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Ana Silva', 'Ana Silva',
   'Estudante de Engenharia Ambiental no IFSP. Reciclo eletrônicos desde 2023.', 'Pessoa Física',
   3600, 85, 127.50, 229.50, NOW() - INTERVAL '14 months'),

  ('a0000000-0000-4000-8000-000000000003', 'bruno.costa@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Bruno Costa', 'Bruno Costa',
   'Técnico em informática. Recupero peças de computador para reuso.', 'Pessoa Física',
   1800, 44, 66.00, 118.80, NOW() - INTERVAL '11 months'),

  ('a0000000-0000-4000-8000-000000000004', 'carla.mendes@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Carla Mendes', 'Carla Mendes',
   'Coordenadora de logística reversa. Levo e-lixo a sério há 5 anos.', 'Empresa',
   7200, 160, 240.00, 432.00, NOW() - INTERVAL '20 months'),

  ('a0000000-0000-4000-8000-000000000005', 'diego.rocha@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Diego Rocha', 'Diego Rocha',
   'Faço manutenção de celulares e destino as baterias corretamente.', 'Empresa',
   950, 23, 34.50, 62.10, NOW() - INTERVAL '9 months'),

  ('a0000000-0000-4000-8000-000000000006', 'elisa.prado@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Elisa Prado', 'Elisa Prado',
   'Professora. Organizo mutirões de coleta na escola.', 'Pessoa Física',
   720, 18, 27.00, 48.60, NOW() - INTERVAL '6 months'),

  ('a0000000-0000-4000-8000-000000000007', 'felipe.araujo@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Felipe Araújo', 'Felipe Araújo',
   'Comecei agora. Descobri que jogava pilha no lixo comum.', 'Pessoa Física',
   420, 10, 15.00, 27.00, NOW() - INTERVAL '3 months'),

  ('a0000000-0000-4000-8000-000000000008', 'gabriela.lima@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Gabriela Lima', 'Gabriela Lima',
   'Designer. Reaproveito componentes em peças de decoração.', 'Pessoa Física',
   280, 7, 10.50, 18.90, NOW() - INTERVAL '2 months');

INSERT INTO desafios (id, titulo, descricao, pontos_recompensa, ativo) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Primeiro Descarte',    'Registre seu primeiro descarte de eletrônico em um ecoponto',  50, TRUE),
  ('c0000000-0000-4000-8000-000000000002', 'Reciclador Frequente', 'Registre 5 descartes ao longo de um mês',                     200, TRUE),
  ('c0000000-0000-4000-8000-000000000003', 'Influenciador Verde',  'Publique 3 posts sobre reciclagem na comunidade',             100, TRUE),
  ('c0000000-0000-4000-8000-000000000004', 'Construtor de Rede',   'Siga 10 outros usuários da plataforma',                        75, TRUE),
  ('c0000000-0000-4000-8000-000000000005', 'Mestre do Descarte',   'Acumule 10 kg de eletrônicos descartados corretamente',       500, TRUE);

-- Coordenadas reais de São Paulo
INSERT INTO ecopontos (id, nome, endereco, latitude, longitude, nivel_ocupacao, ativo) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'Ecoponto IFSP São Paulo', 'R. Pedro Vicente, 625 - Canindé',          -23.5087430, -46.6206820, 35, TRUE),
  ('e0000000-0000-4000-8000-000000000002', 'Ecoponto Sé',             'Praça da Sé, s/n - Sé',                    -23.5503990, -46.6339000, 72, TRUE),
  ('e0000000-0000-4000-8000-000000000003', 'Ecoponto Paulista',       'Av. Paulista, 1578 - Bela Vista',          -23.5614030, -46.6558100, 18, TRUE),
  ('e0000000-0000-4000-8000-000000000004', 'Ecoponto Santana',        'R. Voluntários da Pátria, 1400 - Santana', -23.5010000, -46.6250000, 90, TRUE),
  ('e0000000-0000-4000-8000-000000000005', 'Ecoponto Pinheiros',      'R. dos Pinheiros, 870 - Pinheiros',        -23.5650000, -46.6890000, 45, TRUE);

INSERT INTO recompensas (id, nome, descricao, custo_pontos, disponivel) VALUES
  ('r0000000-0000-4000-8000-000000000001', 'Certificado Digital',     'Certificado de reciclador responsável em PDF',      50, TRUE),
  ('r0000000-0000-4000-8000-000000000002', 'Desconto 10% Loja Verde', 'Cupom em loja parceira de produtos sustentáveis',  100, TRUE),
  ('r0000000-0000-4000-8000-000000000003', 'Voucher Transporte',      'Crédito de R$ 10 no transporte público',           200, TRUE),
  ('r0000000-0000-4000-8000-000000000004', 'Camiseta GO-ECO',         'Camiseta exclusiva feita com material reciclado',  300, TRUE),
  ('r0000000-0000-4000-8000-000000000005', 'Kit Sustentável',         'Caneca, ecobag e canudo reutilizável',             500, TRUE);

-- nivel_autor tem que ser um dos níveis de src/lib/levels.js
-- (Bronze / Prata / Ouro / Platina / Eco Master), senão o selo perde o estilo.
-- Datas escalonadas para o feed não mostrar tudo como "há um minuto".
INSERT INTO publicacoes
  (id, email_autor, nome_autor, nivel_autor, conteudo, curtidas, total_curtidas,
   total_comentarios, peso_kg, tipo_residuo, nome_ecoponto, data_criacao)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'ana.silva@goeco.com', 'Ana Silva', 'Platina',
   'Levei meu notebook antigo ao Ecoponto IFSP hoje. Só a bateria de lítio já evita a contaminação de milhares de litros de água. Vale muito a pena. #reciclagem #elixo',
   '["demo@goeco.com","bruno.costa@goeco.com","carla.mendes@goeco.com"]', 3, 2,
   2.30, 'Notebook', 'Ecoponto IFSP São Paulo', NOW() - INTERVAL '2 hours'),

  ('b0000000-0000-4000-8000-000000000002', 'carla.mendes@goeco.com', 'Carla Mendes', 'Eco Master',
   'Fechamos o mutirão da empresa com 340 kg de eletrônicos destinados corretamente. Foram 62 monitores, 18 impressoras e 4 caixas de cabos. #logisticareversa',
   '["ana.silva@goeco.com","demo@goeco.com","diego.rocha@goeco.com","elisa.prado@goeco.com"]', 4, 0,
   340.00, 'Monitor', 'Ecoponto Santana', NOW() - INTERVAL '8 hours'),

  ('b0000000-0000-4000-8000-000000000003', 'bruno.costa@goeco.com', 'Bruno Costa', 'Ouro',
   'Dica de segurança: antes de descartar um celular, faça a restauração de fábrica e remova o chip. Muita gente esquece e entrega o aparelho com tudo dentro. #dica #seguranca',
   '["ana.silva@goeco.com","felipe.araujo@goeco.com"]', 2, 1,
   NULL, NULL, NULL, NOW() - INTERVAL '1 day'),

  ('b0000000-0000-4000-8000-000000000004', 'elisa.prado@goeco.com', 'Elisa Prado', 'Prata',
   'Os alunos do 9º ano trouxeram 47 pilhas e 12 carregadores velhos de casa. A turma adorou ver o total subindo no painel. Educação ambiental funciona. #escola',
   '["demo@goeco.com","ana.silva@goeco.com","gabriela.lima@goeco.com"]', 3, 1,
   3.80, 'Bateria', 'Ecoponto Pinheiros', NOW() - INTERVAL '2 days'),

  ('b0000000-0000-4000-8000-000000000005', 'gabriela.lima@goeco.com', 'Gabriela Lima', 'Bronze',
   'Transformei placas de circuito antigas em quadros decorativos. O que era lixo virou arte. Quem quiser a técnica, é só chamar. #upcycling #design',
   '["elisa.prado@goeco.com"]', 1, 0,
   NULL, NULL, NULL, NOW() - INTERVAL '4 days'),

  ('b0000000-0000-4000-8000-000000000006', 'demo@goeco.com', 'Usuário Demo', 'Prata',
   'Primeira vez usando a plataforma. Levei dois celulares antigos no Ecoponto Sé e ganhei 80 pontos. Muito mais fácil do que eu imaginava. #primeiravez',
   '["ana.silva@goeco.com","bruno.costa@goeco.com"]', 2, 0,
   0.45, 'Celular', 'Ecoponto Sé', NOW() - INTERVAL '6 days');

INSERT INTO comentarios (id, publicacao_id, email_autor, nome_autor, conteudo, data_criacao) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Muito bom, Ana! Vou levar o meu na semana que vem.', NOW() - INTERVAL '1 hour'),
  ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001',
   'bruno.costa@goeco.com', 'Bruno Costa', 'A bateria é sempre a parte mais crítica mesmo. Boa!', NOW() - INTERVAL '30 minutes'),
  ('d0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003',
   'felipe.araujo@goeco.com', 'Felipe Araújo', 'Eu não sabia disso. Obrigado pelo alerta!', NOW() - INTERVAL '20 hours'),
  ('d0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004',
   'ana.silva@goeco.com', 'Ana Silva', 'Parabéns pelo trabalho com a turma, Elisa!', NOW() - INTERVAL '1 day');

-- tipo_material e unidade precisam bater com as listas de
-- MarketplaceFilters.jsx e CreateProductModal.jsx.
INSERT INTO produtos
  (id, titulo, descricao, tipo_material, quantidade, unidade, preco, localizacao, email_vendedor,
   nome_vendedor, tipo_vendedor, avaliacao_vendedor, verificado, alta_procura, status, data_criacao)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'Placas-mãe para recuperação',
   'Lote de 12 placas-mãe de desktop, retiradas de máquinas funcionais. Ideais para recuperação de componentes.',
   'Placas', 12, 'unidades', 180.00, 'São Paulo - SP',
   'bruno.costa@goeco.com', 'Bruno Costa', 'Pessoa Física', 4.80, TRUE, TRUE, 'Disponível', NOW() - INTERVAL '5 hours'),

  ('f0000000-0000-4000-8000-000000000002', 'Sucata de cabos de cobre',
   'Cabos de rede e de energia já separados por tipo, prontos para reciclagem.',
   'Cabos', 8.5, 'kg', 95.00, 'Guarulhos - SP',
   'ana.silva@goeco.com', 'Ana Silva', 'Pessoa Física', 4.60, FALSE, FALSE, 'Disponível', NOW() - INTERVAL '1 day'),

  ('f0000000-0000-4000-8000-000000000003', 'Monitores LCD 19 polegadas',
   'Seis monitores retirados de escritório. Quatro ligam normalmente, dois são para peças.',
   'Monitores', 6, 'unidades', 240.00, 'São Paulo - SP',
   'carla.mendes@goeco.com', 'Carla Mendes', 'Empresa', 5.00, TRUE, FALSE, 'Disponível', NOW() - INTERVAL '2 days'),

  ('f0000000-0000-4000-8000-000000000004', 'Baterias de notebook usadas',
   'Vinte baterias de notebook para destinação correta. Não funcionam mais.',
   'Baterias', 20, 'unidades', 60.00, 'Osasco - SP',
   'diego.rocha@goeco.com', 'Diego Rocha', 'Empresa', 4.30, TRUE, TRUE, 'Disponível', NOW() - INTERVAL '3 days'),

  ('f0000000-0000-4000-8000-000000000005', 'Celulares para desmonte',
   'Quinze aparelhos com tela quebrada. Placas e câmeras em bom estado.',
   'Celulares', 15, 'unidades', 320.00, 'São Paulo - SP',
   'diego.rocha@goeco.com', 'Diego Rocha', 'Empresa', 4.30, TRUE, FALSE, 'Disponível', NOW() - INTERVAL '6 days');

INSERT INTO seguidores (id, email_seguidor, email_seguido, data_criacao) VALUES
  ('50000000-0000-4000-8000-000000000001', 'demo@goeco.com',         'ana.silva@goeco.com',    NOW() - INTERVAL '20 days'),
  ('50000000-0000-4000-8000-000000000002', 'demo@goeco.com',         'bruno.costa@goeco.com',  NOW() - INTERVAL '18 days'),
  ('50000000-0000-4000-8000-000000000003', 'demo@goeco.com',         'carla.mendes@goeco.com', NOW() - INTERVAL '15 days'),
  ('50000000-0000-4000-8000-000000000004', 'demo@goeco.com',         'elisa.prado@goeco.com',  NOW() - INTERVAL '9 days'),
  ('50000000-0000-4000-8000-000000000005', 'ana.silva@goeco.com',    'demo@goeco.com',         NOW() - INTERVAL '19 days'),
  ('50000000-0000-4000-8000-000000000006', 'bruno.costa@goeco.com',  'demo@goeco.com',         NOW() - INTERVAL '12 days'),
  ('50000000-0000-4000-8000-000000000007', 'elisa.prado@goeco.com',  'ana.silva@goeco.com',    NOW() - INTERVAL '7 days'),
  ('50000000-0000-4000-8000-000000000008', 'felipe.araujo@goeco.com','bruno.costa@goeco.com',  NOW() - INTERVAL '5 days');

INSERT INTO conversas
  (id, participantes, nomes_participantes, ultima_mensagem, data_ultima_mensagem, e_grupo, data_criacao)
VALUES
  ('60000000-0000-4000-8000-000000000001',
   '["demo@goeco.com","ana.silva@goeco.com"]', '["Usuário Demo","Ana Silva"]',
   'Combinado! Te encontro lá sábado de manhã.', NOW() - INTERVAL '40 minutes', FALSE, NOW() - INTERVAL '3 days'),
  ('60000000-0000-4000-8000-000000000002',
   '["demo@goeco.com","bruno.costa@goeco.com"]', '["Usuário Demo","Bruno Costa"]',
   'Tenho interesse nas placas-mãe. Ainda estão disponíveis?', NOW() - INTERVAL '4 hours', FALSE, NOW() - INTERVAL '4 hours');

INSERT INTO mensagens (id, conversa_id, email_remetente, nome_remetente, conteudo, data_criacao) VALUES
  ('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001',
   'ana.silva@goeco.com', 'Ana Silva', 'Oi! Vi que você também leva material no Ecoponto IFSP.', NOW() - INTERVAL '3 days'),
  ('70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Oi Ana! Sim, fui lá pela primeira vez semana passada.', NOW() - INTERVAL '3 days' + INTERVAL '10 minutes'),
  ('70000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000001',
   'ana.silva@goeco.com', 'Ana Silva', 'Estou juntando um lote maior para levar sábado. Quer ir junto?', NOW() - INTERVAL '1 hour'),
  ('70000000-0000-4000-8000-000000000004', '60000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Combinado! Te encontro lá sábado de manhã.', NOW() - INTERVAL '40 minutes'),
  ('70000000-0000-4000-8000-000000000005', '60000000-0000-4000-8000-000000000002',
   'demo@goeco.com', 'Usuário Demo', 'Tenho interesse nas placas-mãe. Ainda estão disponíveis?', NOW() - INTERVAL '4 hours');

-- tipo precisa ser like / comment / follow / challenge (Notifications.jsx)
INSERT INTO notificacoes (id, email_usuario, tipo, titulo, mensagem, lida, de_usuario, publicacao_id, data_criacao) VALUES
  ('80000000-0000-4000-8000-000000000001', 'demo@goeco.com', 'like',
   'Curtida no seu post ❤️', 'Ana Silva curtiu sua publicação.', FALSE,
   'ana.silva@goeco.com', 'b0000000-0000-4000-8000-000000000006', NOW() - INTERVAL '25 minutes'),
  ('80000000-0000-4000-8000-000000000002', 'demo@goeco.com', 'follow',
   'Novo seguidor!', 'Bruno Costa começou a te seguir. 👥', FALSE,
   'bruno.costa@goeco.com', NULL, NOW() - INTERVAL '3 hours'),
  ('80000000-0000-4000-8000-000000000003', 'demo@goeco.com', 'challenge',
   'Desafio concluído 🎯', 'Você completou "Reciclador Frequente" e ganhou 200 pontos.', FALSE,
   NULL, NULL, NOW() - INTERVAL '1 day'),
  ('80000000-0000-4000-8000-000000000004', 'demo@goeco.com', 'comment',
   'Novo comentário 💬', 'Bruno Costa: "A bateria é sempre a parte mais crítica mesmo. Boa!"', TRUE,
   'bruno.costa@goeco.com', 'b0000000-0000-4000-8000-000000000001', NOW() - INTERVAL '2 days'),
  ('80000000-0000-4000-8000-000000000005', 'demo@goeco.com', 'like',
   'Curtida no seu post ❤️', 'Carla Mendes curtiu sua publicação.', TRUE,
   'carla.mendes@goeco.com', 'b0000000-0000-4000-8000-000000000006', NOW() - INTERVAL '5 days');

-- ============================================================
-- VERIFICAÇÃO
--
-- O resultado esperado é exatamente:
--   usuarios 8 | desafios 5 | ecopontos 5 | recompensas 5 | publicacoes 6
--   comentarios 4 | produtos 5 | seguidores 8 | conversas 2
--   mensagens 5 | notificacoes 5
--
-- Números diferentes significam que algum INSERT falhou — role a aba
-- Output do Workbench para achar a linha em vermelho.
-- ============================================================

SELECT 'Banco GO-ECO criado com sucesso!' AS status;

SELECT 'usuarios' AS tabela, COUNT(*) AS registros FROM usuarios
UNION ALL SELECT 'desafios',     COUNT(*) FROM desafios
UNION ALL SELECT 'ecopontos',    COUNT(*) FROM ecopontos
UNION ALL SELECT 'recompensas',  COUNT(*) FROM recompensas
UNION ALL SELECT 'publicacoes',  COUNT(*) FROM publicacoes
UNION ALL SELECT 'comentarios',  COUNT(*) FROM comentarios
UNION ALL SELECT 'produtos',     COUNT(*) FROM produtos
UNION ALL SELECT 'seguidores',   COUNT(*) FROM seguidores
UNION ALL SELECT 'conversas',    COUNT(*) FROM conversas
UNION ALL SELECT 'mensagens',    COUNT(*) FROM mensagens
UNION ALL SELECT 'notificacoes', COUNT(*) FROM notificacoes;
CREATE TABLE configuracoes (
  chave            TEXT PRIMARY KEY,
  valor            TEXT NOT NULL,
  data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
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

CREATE INDEX idx_publicacoes_autor_data ON publicacoes (email_autor, data_criacao DESC);
CREATE INDEX idx_publicacoes_data ON publicacoes (data_criacao DESC);
CREATE INDEX idx_comentarios_publicacao ON comentarios (publicacao_id, data_criacao DESC);
CREATE INDEX idx_desafios_ativo ON desafios (ativo);
CREATE INDEX idx_ecopontos_ativo ON ecopontos (ativo);
CREATE INDEX idx_seguidores_seguido ON seguidores (email_seguido);
CREATE INDEX idx_conversas_data ON conversas (data_ultima_mensagem DESC);
CREATE INDEX idx_mensagens_conversa ON mensagens (conversa_id, data_criacao);
CREATE INDEX idx_notificacoes_usuario ON notificacoes (email_usuario, lida, data_criacao DESC);
CREATE INDEX idx_produtos_vendedor_data ON produtos (email_vendedor, data_criacao DESC);
CREATE INDEX idx_produtos_data ON produtos (data_criacao DESC);
CREATE INDEX idx_recompensas_disponivel ON recompensas (disponivel);

CREATE TRIGGER trg_usuarios_atualizacao BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION atualizar_data_atualizacao();
CREATE TRIGGER trg_publicacoes_atualizacao BEFORE UPDATE ON publicacoes
  FOR EACH ROW EXECUTE FUNCTION atualizar_data_atualizacao();
CREATE TRIGGER trg_conversas_atualizacao BEFORE UPDATE ON conversas
  FOR EACH ROW EXECUTE FUNCTION atualizar_data_atualizacao();
CREATE TRIGGER trg_produtos_atualizacao BEFORE UPDATE ON produtos
  FOR EACH ROW EXECUTE FUNCTION atualizar_data_atualizacao();


