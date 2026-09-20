-- ============================================================
-- GOECO - Script de criação do banco de dados MySQL
-- Execute no MySQL Workbench: abra este arquivo e clique no raio (⚡)
-- ============================================================

CREATE DATABASE IF NOT EXISTS goeco
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE goeco;

-- ============================================================
-- TABELAS
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id              CHAR(36)     NOT NULL PRIMARY KEY,
  email           VARCHAR(191) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  full_name       VARCHAR(255) NOT NULL,
  display_name    VARCHAR(255),
  bio             TEXT,
  avatar_url      LONGTEXT,
  banner_url      LONGTEXT,
  points          INT          NOT NULL DEFAULT 0,
  total_discards  INT          NOT NULL DEFAULT 0,
  total_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
  co2_saved_kg    DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_date    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS posts (
  id             CHAR(36)     NOT NULL PRIMARY KEY,
  author_email   VARCHAR(191) NOT NULL,
  content        TEXT         NOT NULL,
  image_url      LONGTEXT,
  likes          JSON,
  likes_count    INT          NOT NULL DEFAULT 0,
  comments_count INT          NOT NULL DEFAULT 0,
  created_date   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_posts_author FOREIGN KEY (author_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_posts_author (author_email),
  INDEX idx_posts_created (created_date DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS comments (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  post_id      CHAR(36)     NOT NULL,
  author_email VARCHAR(191) NOT NULL,
  content      TEXT         NOT NULL,
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_post FOREIGN KEY (post_id)
    REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_author FOREIGN KEY (author_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_comments_post (post_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS challenges (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  description  TEXT,
  active       BOOLEAN      NOT NULL DEFAULT TRUE,
  points       INT          NOT NULL DEFAULT 0,
  type         VARCHAR(100),
  deadline     DATETIME,
  target_count INT          NOT NULL DEFAULT 1,
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ecopoints (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  name         VARCHAR(255) NOT NULL,
  address      TEXT,
  lat          DECIMAL(10,6),
  lng          DECIMAL(10,6),
  active       BOOLEAN      NOT NULL DEFAULT TRUE,
  materials    JSON,
  phone        VARCHAR(50),
  hours        VARCHAR(100),
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS follows (
  id              CHAR(36)     NOT NULL PRIMARY KEY,
  follower_email  VARCHAR(191) NOT NULL,
  following_email VARCHAR(191) NOT NULL,
  created_date    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_follow (follower_email, following_email),
  CONSTRAINT fk_follows_follower FOREIGN KEY (follower_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_follows_following FOREIGN KEY (following_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_follows_following (following_email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS conversations (
  id           CHAR(36)  NOT NULL PRIMARY KEY,
  participants JSON      NOT NULL,
  last_message TEXT,
  created_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
  id              CHAR(36)     NOT NULL PRIMARY KEY,
  conversation_id CHAR(36)     NOT NULL,
  sender_email    VARCHAR(191) NOT NULL,
  content         TEXT         NOT NULL,
  created_date    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_messages_conv FOREIGN KEY (conversation_id)
    REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_messages_conv (conversation_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  user_email   VARCHAR(191) NOT NULL,
  type         VARCHAR(50)  NOT NULL,
  message      TEXT,
  is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
  from_email   VARCHAR(191),
  post_id      CHAR(36),
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_notif_user (user_email, is_read)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  description  TEXT,
  price        DECIMAL(10,2) NOT NULL DEFAULT 0,
  images       JSON,
  seller_email VARCHAR(191) NOT NULL,
  category     VARCHAR(100),
  cond         VARCHAR(50),
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_email)
    REFERENCES users(email) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_products_seller (seller_email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reward_items (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  description  TEXT,
  points_cost  INT          NOT NULL DEFAULT 0,
  available    BOOLEAN      NOT NULL DEFAULT TRUE,
  image_url    LONGTEXT,
  category     VARCHAR(100),
  created_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- DADOS DE EXEMPLO
-- ============================================================

-- Usuário demo — email: demo@goeco.com / senha: 123456
INSERT IGNORE INTO users
  (id, email, password_hash, full_name, display_name, bio, points, total_discards, total_weight_kg, co2_saved_kg)
VALUES (
  UUID(),
  'demo@goeco.com',
  '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
  'Usuário Demo',
  'Usuário Demo',
  'Conta de demonstração da plataforma GO-ECO.',
  150, 3, 4.20, 7.60
);

INSERT IGNORE INTO challenges (id, title, description, active, points, type, target_count) VALUES
(UUID(), 'Primeiro Descarte',    'Realize seu primeiro descarte de eletrônico em um ecoponto', TRUE,  50, 'descarte', 1),
(UUID(), 'Reciclador Frequente', 'Realize 5 descartes em um mês',                              TRUE, 200, 'descarte', 5),
(UUID(), 'Influenciador Verde',  'Publique 3 posts sobre reciclagem na comunidade',            TRUE, 100, 'post',     3),
(UUID(), 'Construtor de Rede',   'Siga 10 outros usuários da plataforma',                      TRUE,  75, 'social',  10),
(UUID(), 'Mestre do Descarte',   'Descarte 10 kg de eletrônicos',                              TRUE, 500, 'peso',    10);

INSERT IGNORE INTO ecopoints (id, name, address, lat, lng, active, materials, phone, hours) VALUES
(UUID(), 'Ecoponto Centro',   'Rua das Flores, 100 - Centro',      -23.550500, -46.633300, TRUE, '["Celular","Computador","Tablet","Bateria"]',        '(11) 1234-5678', 'Seg-Sex 8h-18h'),
(UUID(), 'Ecoponto Norte',    'Av. Norte, 500 - Bairro Norte',     -23.530000, -46.620000, TRUE, '["TV","Monitor","Notebook","Cabo"]',                '(11) 8765-4321', 'Seg-Sab 9h-17h'),
(UUID(), 'Ecoponto Shopping', 'Shopping Center - Piso L2',         -23.560000, -46.650000, TRUE, '["Celular","Carregador","Fone de ouvido"]',         NULL,             'Todos os dias 10h-22h'),
(UUID(), 'Ecoponto IFSP',     'IFSP - Campus São Paulo',           -23.548900, -46.638800, TRUE, '["Computador","Impressora","HD","Memória RAM"]',    '(11) 3775-4502', 'Seg-Sex 7h-22h');

INSERT IGNORE INTO reward_items (id, title, description, points_cost, available, category) VALUES
(UUID(), 'Desconto 10% Loja Verde', 'Cupom de desconto em loja parceira de produtos sustentáveis', 100, TRUE, 'Desconto'),
(UUID(), 'Camiseta GO-ECO',         'Camiseta exclusiva da plataforma em material reciclado',      300, TRUE, 'Brinde'),
(UUID(), 'Voucher Transporte',      'Crédito de R$10 em transporte público',                       200, TRUE, 'Vale'),
(UUID(), 'Kit Sustentável',         'Kit com caneca, ecobag e canudo reutilizável',                500, TRUE, 'Brinde'),
(UUID(), 'Certificado Digital',     'Certificado de reciclador responsável',                        50, TRUE, 'Digital');

-- ============================================================
-- VERIFICAÇÃO
-- ============================================================

SELECT 'Banco GOECO criado com sucesso!' AS status;
SHOW TABLES;
