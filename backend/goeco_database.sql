-- ============================================================
-- GO-ECO — Banco de dados MySQL
--
-- Como executar no MySQL Workbench:
--   1. File > Open SQL Script... > selecione este arquivo
--   2. Clique no raio (Run) ou pressione Ctrl+Shift+Enter
--   3. Botão direito em SCHEMAS > Refresh All
--
-- Testado em MySQL 8.0.46.
--
-- ATENÇÃO: a primeira linha APAGA o banco goeco se ele já existir.
-- Isso é proposital — garante que você fique com o schema correto mesmo
-- tendo rodado uma versão anterior deste script. Se algum dia você tiver
-- dados reais aqui que não queira perder, comente a linha do DROP.
-- ============================================================

DROP DATABASE IF EXISTS goeco;

CREATE DATABASE goeco
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE goeco;

-- ============================================================
-- TABELAS
--
-- Os nomes das colunas seguem exatamente os campos que o frontend
-- React lê e grava. Duas exceções, porque são palavras reservadas
-- no MySQL: `read` virou is_read e `condition` não é usada.
-- A API devolve os nomes originais.
-- ============================================================

CREATE TABLE users (
  id              CHAR(36)      NOT NULL PRIMARY KEY,
  email           VARCHAR(191)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255)  NOT NULL,
  full_name       VARCHAR(255)  NOT NULL,
  display_name    VARCHAR(255),
  bio             TEXT,
  avatar_url      LONGTEXT,
  banner_url      LONGTEXT,
  seller_type     VARCHAR(50)   NOT NULL DEFAULT 'Pessoa Física',
  points          INT           NOT NULL DEFAULT 0,
  total_discards  INT           NOT NULL DEFAULT 0,
  total_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
  co2_saved_kg    DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_date    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE posts (
  id             CHAR(36)      NOT NULL PRIMARY KEY,
  author_email   VARCHAR(191)  NOT NULL,
  author_name    VARCHAR(255),
  author_avatar  LONGTEXT,
  author_level   VARCHAR(100),
  content        TEXT          NOT NULL,
  image_url      LONGTEXT,
  likes          JSON          NOT NULL,
  likes_count    INT           NOT NULL DEFAULT 0,
  comments_count INT           NOT NULL DEFAULT 0,
  waste_kg       DECIMAL(10,2),
  waste_type     VARCHAR(100),
  eco_point_name VARCHAR(255),
  location       VARCHAR(255),
  achievement    VARCHAR(255),
  created_date   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_posts_author FOREIGN KEY (author_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_posts_autor_data (author_email, created_date DESC),
  INDEX idx_posts_data (created_date DESC)
) ENGINE=InnoDB;

CREATE TABLE comments (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  post_id      CHAR(36)     NOT NULL,
  author_email VARCHAR(191) NOT NULL,
  author_name  VARCHAR(255),
  content      TEXT         NOT NULL,
  created_date DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_post FOREIGN KEY (post_id)
    REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_author FOREIGN KEY (author_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_comments_post_data (post_id, created_date DESC)
) ENGINE=InnoDB;

CREATE TABLE challenges (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  points_reward INT          NOT NULL DEFAULT 0,
  active        BOOLEAN      NOT NULL DEFAULT TRUE,
  created_date  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_challenges_ativo (active)
) ENGINE=InnoDB;

CREATE TABLE ecopoints (
  id               CHAR(36)      NOT NULL PRIMARY KEY,
  name             VARCHAR(255)  NOT NULL,
  address          TEXT,
  latitude         DECIMAL(10,7) NOT NULL,
  longitude        DECIMAL(10,7) NOT NULL,
  occupancy_level  INT           NOT NULL DEFAULT 0,
  active           BOOLEAN       NOT NULL DEFAULT TRUE,
  created_date     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ecopoints_ativo (active)
) ENGINE=InnoDB;

CREATE TABLE follows (
  id              CHAR(36)     NOT NULL PRIMARY KEY,
  follower_email  VARCHAR(191) NOT NULL,
  following_email VARCHAR(191) NOT NULL,
  created_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_follow (follower_email, following_email),
  CONSTRAINT fk_follows_follower FOREIGN KEY (follower_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_follows_following FOREIGN KEY (following_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_follows_seguindo (following_email)
) ENGINE=InnoDB;

CREATE TABLE conversations (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  participants      JSON         NOT NULL,
  participant_names JSON         NOT NULL,
  last_message      TEXT,
  last_message_date DATETIME,
  is_group          BOOLEAN      NOT NULL DEFAULT FALSE,
  group_name        VARCHAR(255),
  created_date      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_conversas_data (last_message_date DESC)
) ENGINE=InnoDB;

CREATE TABLE messages (
  id              CHAR(36)     NOT NULL PRIMARY KEY,
  conversation_id CHAR(36)     NOT NULL,
  sender_email    VARCHAR(191) NOT NULL,
  sender_name     VARCHAR(255),
  content         TEXT         NOT NULL,
  created_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_messages_conversa FOREIGN KEY (conversation_id)
    REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_remetente FOREIGN KEY (sender_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_messages_conversa_data (conversation_id, created_date)
) ENGINE=InnoDB;

-- is_read porque READ é palavra reservada no MySQL.
-- from_user guarda o email de quem gerou a notificação (é o nome que o frontend envia).
CREATE TABLE notifications (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  user_email   VARCHAR(191) NOT NULL,
  type         VARCHAR(50)  NOT NULL,
  title        VARCHAR(255),
  message      TEXT,
  is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
  from_user    VARCHAR(191),
  post_id      CHAR(36),
  created_date DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notif_post FOREIGN KEY (post_id)
    REFERENCES posts(id) ON DELETE CASCADE,
  INDEX idx_notif_user_lida (user_email, is_read, created_date DESC)
) ENGINE=InnoDB;

CREATE TABLE products (
  id             CHAR(36)      NOT NULL PRIMARY KEY,
  title          VARCHAR(255)  NOT NULL,
  description    TEXT,
  material_type  VARCHAR(100)  NOT NULL DEFAULT 'Outros',
  quantity       DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit           VARCHAR(20)   NOT NULL DEFAULT 'kg',
  price          DECIMAL(10,2) NOT NULL DEFAULT 0,
  location       VARCHAR(255),
  image_url      LONGTEXT,
  seller_email   VARCHAR(191)  NOT NULL,
  seller_name    VARCHAR(255),
  seller_type    VARCHAR(50)   NOT NULL DEFAULT 'Pessoa Física',
  seller_rating  DECIMAL(3,2),
  verified       BOOLEAN       NOT NULL DEFAULT FALSE,
  high_demand    BOOLEAN       NOT NULL DEFAULT FALSE,
  status         VARCHAR(50)   NOT NULL DEFAULT 'Disponível',
  created_date   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_products_vendedor_data (seller_email, created_date DESC),
  INDEX idx_products_data (created_date DESC)
) ENGINE=InnoDB;

-- A tela de Gamificação mostra reward.name (não title).
CREATE TABLE reward_items (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  name         VARCHAR(255) NOT NULL,
  description  TEXT,
  points_cost  INT          NOT NULL DEFAULT 0,
  available    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_date DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rewards_disponivel (available)
) ENGINE=InnoDB;

-- ============================================================
-- DADOS DE EXEMPLO
--
-- Os ids são fixos (não UUID() aleatório) para que reexecutar o
-- script não duplique nada.
-- ============================================================

-- Senha: 123456
INSERT INTO users
  (id, email, password_hash, full_name, display_name, bio, points, total_discards, total_weight_kg, co2_saved_kg)
VALUES
  ('a0000000-0000-4000-8000-000000000001', 'demo@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Usuário Demo', 'Usuário Demo',
   'Conta de demonstração da plataforma GO-ECO.', 150, 3, 4.20, 7.60),
  ('a0000000-0000-4000-8000-000000000002', 'ana.silva@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Ana Silva', 'Ana Silva',
   'Estudante de Engenharia Ambiental. Reciclo eletrônicos desde 2023.', 480, 12, 18.50, 33.30),
  ('a0000000-0000-4000-8000-000000000003', 'bruno.costa@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Bruno Costa', 'Bruno Costa',
   'Técnico em informática. Reaproveito peças de computador.', 230, 6, 9.80, 17.60);

INSERT INTO challenges (id, title, description, points_reward, active) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Primeiro Descarte',    'Registre seu primeiro descarte de eletrônico em um ecoponto',  50, TRUE),
  ('c0000000-0000-4000-8000-000000000002', 'Reciclador Frequente', 'Registre 5 descartes ao longo de um mês',                     200, TRUE),
  ('c0000000-0000-4000-8000-000000000003', 'Influenciador Verde',  'Publique 3 posts sobre reciclagem na comunidade',             100, TRUE),
  ('c0000000-0000-4000-8000-000000000004', 'Construtor de Rede',   'Siga 10 outros usuários da plataforma',                        75, TRUE),
  ('c0000000-0000-4000-8000-000000000005', 'Mestre do Descarte',   'Acumule 10 kg de eletrônicos descartados corretamente',       500, TRUE);

INSERT INTO ecopoints (id, name, address, latitude, longitude, occupancy_level, active) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'Ecoponto IFSP São Paulo', 'R. Pedro Vicente, 625 - Canindé, São Paulo',    -23.5087430, -46.6206820, 35, TRUE),
  ('e0000000-0000-4000-8000-000000000002', 'Ecoponto Centro',         'Praça da Sé, s/n - Sé, São Paulo',              -23.5503990, -46.6339000, 72, TRUE),
  ('e0000000-0000-4000-8000-000000000003', 'Ecoponto Paulista',       'Av. Paulista, 1578 - Bela Vista, São Paulo',    -23.5614030, -46.6558100, 18, TRUE),
  ('e0000000-0000-4000-8000-000000000004', 'Ecoponto Santana',        'R. Voluntários da Pátria, 1400 - Santana',      -23.5010000, -46.6250000, 90, TRUE),
  ('e0000000-0000-4000-8000-000000000005', 'Ecoponto Pinheiros',      'R. dos Pinheiros, 870 - Pinheiros, São Paulo',  -23.5650000, -46.6890000, 45, TRUE);

INSERT INTO reward_items (id, name, description, points_cost, available) VALUES
  ('r0000000-0000-4000-8000-000000000001', 'Certificado Digital',      'Certificado de reciclador responsável em PDF',                50, TRUE),
  ('r0000000-0000-4000-8000-000000000002', 'Desconto 10% Loja Verde',  'Cupom em loja parceira de produtos sustentáveis',            100, TRUE),
  ('r0000000-0000-4000-8000-000000000003', 'Voucher Transporte',       'Crédito de R$ 10 no transporte público',                     200, TRUE),
  ('r0000000-0000-4000-8000-000000000004', 'Camiseta GO-ECO',          'Camiseta exclusiva feita com material reciclado',            300, TRUE),
  ('r0000000-0000-4000-8000-000000000005', 'Kit Sustentável',          'Caneca, ecobag e canudo reutilizável',                       500, TRUE);

INSERT INTO posts
  (id, author_email, author_name, author_level, content, likes, likes_count, comments_count, waste_kg, waste_type, eco_point_name)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'ana.silva@goeco.com', 'Ana Silva', 'Guardião Verde',
   'Levei meu notebook antigo ao Ecoponto IFSP hoje. A bateria de lítio sozinha já evita a contaminação de milhares de litros de água. Vale muito a pena!',
   '["demo@goeco.com","bruno.costa@goeco.com"]', 2, 1, 2.30, 'Notebook', 'Ecoponto IFSP São Paulo'),
  ('b0000000-0000-4000-8000-000000000002', 'bruno.costa@goeco.com', 'Bruno Costa', 'Reciclador',
   'Dica: antes de descartar um celular, faça a restauração de fábrica e remova o chip. Segurança em primeiro lugar.',
   '["ana.silva@goeco.com"]', 1, 0, NULL, NULL, NULL);

INSERT INTO comments (id, post_id, author_email, author_name, content) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Muito bom, Ana! Vou levar o meu na semana que vem.');

INSERT INTO products
  (id, title, description, material_type, quantity, unit, price, location, seller_email, seller_name, status, verified)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'Placas-mãe para recuperação',
   'Lote de 12 placas-mãe de desktop para recuperação de componentes.',
   'Eletrônicos', 12, 'un', 180.00, 'São Paulo - SP',
   'bruno.costa@goeco.com', 'Bruno Costa', 'Disponível', TRUE),
  ('f0000000-0000-4000-8000-000000000002', 'Sucata de cabos de cobre',
   'Cabos de rede e energia separados por tipo, prontos para reciclagem.',
   'Metais', 8.5, 'kg', 95.00, 'Guarulhos - SP',
   'ana.silva@goeco.com', 'Ana Silva', 'Disponível', FALSE);

-- ============================================================
-- VERIFICAÇÃO — confira os números abaixo depois de executar
-- ============================================================

SELECT 'Banco GO-ECO criado com sucesso!' AS status;

SELECT 'usuarios' AS tabela, COUNT(*) AS registros FROM users
UNION ALL SELECT 'desafios',    COUNT(*) FROM challenges
UNION ALL SELECT 'ecopontos',   COUNT(*) FROM ecopoints
UNION ALL SELECT 'recompensas', COUNT(*) FROM reward_items
UNION ALL SELECT 'posts',       COUNT(*) FROM posts
UNION ALL SELECT 'comentarios', COUNT(*) FROM comments
UNION ALL SELECT 'produtos',    COUNT(*) FROM products;
