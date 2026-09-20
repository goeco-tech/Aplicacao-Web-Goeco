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
-- ATENÇÃO: o DROP DATABASE abaixo APAGA o banco goeco se ele já existir.
-- Isso é proposital — garante que você fique com o schema correto mesmo
-- tendo rodado uma versão anterior deste script.
--
-- Se algum dia houver dados reais aqui que você não queira perder, comente
-- as DUAS linhas (DROP DATABASE e CREATE DATABASE) — comentar só o DROP faz
-- o CREATE falhar com "database exists".
-- ============================================================

DROP DATABASE IF EXISTS goeco;

CREATE DATABASE goeco
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE goeco;

-- Garante UTF-8 mesmo se o script for executado pelo cmd/PowerShell,
-- onde o cliente cairia em latin1 e quebraria os acentos sem avisar.
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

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
  likes          JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  likes_count    INT           NOT NULL DEFAULT 0,
  comments_count INT           NOT NULL DEFAULT 0,
  waste_kg       DECIMAL(10,2),
  waste_type     VARCHAR(100),
  eco_point_name VARCHAR(255),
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
  participants      JSON         NOT NULL DEFAULT (JSON_ARRAY()),
  participant_names JSON         NOT NULL DEFAULT (JSON_ARRAY()),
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
-- Os ids são fixos (e não UUID() aleatório) para que reexecutar o
-- script não duplique nada.
--
-- Os valores de material_type, unit, author_level e type de notificação
-- precisam casar com as listas fixas do frontend — usar um valor fora
-- delas faz o filtro do marketplace zerar ou o selo de nível sumir.
-- ============================================================

-- Senha de todos: 123456
-- Pontos espalhados de propósito, para o ranking e o gráfico de níveis
-- terem mais de uma faixa. Proporções: ~40 pts e ~1,5 kg por descarte,
-- ~1,8 kg de CO2 evitado por kg descartado.
INSERT INTO users
  (id, email, password_hash, full_name, display_name, bio, seller_type,
   points, total_discards, total_weight_kg, co2_saved_kg, created_date)
VALUES
  ('a0000000-0000-4000-8000-000000000001', 'demo@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Usuário Demo', 'Usuário Demo',
   'Conta de demonstração da plataforma GO-ECO.', 'Pessoa Física',
   620, 15, 22.50, 40.50, NOW() - INTERVAL 8 MONTH),

  ('a0000000-0000-4000-8000-000000000002', 'ana.silva@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Ana Silva', 'Ana Silva',
   'Estudante de Engenharia Ambiental no IFSP. Reciclo eletrônicos desde 2023.', 'Pessoa Física',
   3600, 85, 127.50, 229.50, NOW() - INTERVAL 14 MONTH),

  ('a0000000-0000-4000-8000-000000000003', 'bruno.costa@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Bruno Costa', 'Bruno Costa',
   'Técnico em informática. Recupero peças de computador para reuso.', 'Pessoa Física',
   1800, 44, 66.00, 118.80, NOW() - INTERVAL 11 MONTH),

  ('a0000000-0000-4000-8000-000000000004', 'carla.mendes@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Carla Mendes', 'Carla Mendes',
   'Coordenadora de logística reversa. Levo e-lixo a sério há 5 anos.', 'Empresa',
   7200, 160, 240.00, 432.00, NOW() - INTERVAL 20 MONTH),

  ('a0000000-0000-4000-8000-000000000005', 'diego.rocha@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Diego Rocha', 'Diego Rocha',
   'Faço manutenção de celulares e destino as baterias corretamente.', 'Empresa',
   950, 23, 34.50, 62.10, NOW() - INTERVAL 9 MONTH),

  ('a0000000-0000-4000-8000-000000000006', 'elisa.prado@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Elisa Prado', 'Elisa Prado',
   'Professora. Organizo mutirões de coleta na escola.', 'Pessoa Física',
   720, 18, 27.00, 48.60, NOW() - INTERVAL 6 MONTH),

  ('a0000000-0000-4000-8000-000000000007', 'felipe.araujo@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Felipe Araújo', 'Felipe Araújo',
   'Comecei agora. Descobri que jogava pilha no lixo comum.', 'Pessoa Física',
   420, 10, 15.00, 27.00, NOW() - INTERVAL 3 MONTH),

  ('a0000000-0000-4000-8000-000000000008', 'gabriela.lima@goeco.com',
   '$2a$10$pWbl0kuO2B8LOcgD9fDKPu.wDzsN7r1qQ4DNwnqDaxqyfT8hPzuCu',
   'Gabriela Lima', 'Gabriela Lima',
   'Designer. Reaproveito componentes em peças de decoração.', 'Pessoa Física',
   280, 7, 10.50, 18.90, NOW() - INTERVAL 2 MONTH);

INSERT INTO challenges (id, title, description, points_reward, active) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Primeiro Descarte',    'Registre seu primeiro descarte de eletrônico em um ecoponto',  50, TRUE),
  ('c0000000-0000-4000-8000-000000000002', 'Reciclador Frequente', 'Registre 5 descartes ao longo de um mês',                     200, TRUE),
  ('c0000000-0000-4000-8000-000000000003', 'Influenciador Verde',  'Publique 3 posts sobre reciclagem na comunidade',             100, TRUE),
  ('c0000000-0000-4000-8000-000000000004', 'Construtor de Rede',   'Siga 10 outros usuários da plataforma',                        75, TRUE),
  ('c0000000-0000-4000-8000-000000000005', 'Mestre do Descarte',   'Acumule 10 kg de eletrônicos descartados corretamente',       500, TRUE);

-- Coordenadas reais de São Paulo
INSERT INTO ecopoints (id, name, address, latitude, longitude, occupancy_level, active) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'Ecoponto IFSP São Paulo', 'R. Pedro Vicente, 625 - Canindé',            -23.5087430, -46.6206820, 35, TRUE),
  ('e0000000-0000-4000-8000-000000000002', 'Ecoponto Sé',             'Praça da Sé, s/n - Sé',                      -23.5503990, -46.6339000, 72, TRUE),
  ('e0000000-0000-4000-8000-000000000003', 'Ecoponto Paulista',       'Av. Paulista, 1578 - Bela Vista',            -23.5614030, -46.6558100, 18, TRUE),
  ('e0000000-0000-4000-8000-000000000004', 'Ecoponto Santana',        'R. Voluntários da Pátria, 1400 - Santana',   -23.5010000, -46.6250000, 90, TRUE),
  ('e0000000-0000-4000-8000-000000000005', 'Ecoponto Pinheiros',      'R. dos Pinheiros, 870 - Pinheiros',          -23.5650000, -46.6890000, 45, TRUE);

INSERT INTO reward_items (id, name, description, points_cost, available) VALUES
  ('r0000000-0000-4000-8000-000000000001', 'Certificado Digital',     'Certificado de reciclador responsável em PDF',      50, TRUE),
  ('r0000000-0000-4000-8000-000000000002', 'Desconto 10% Loja Verde', 'Cupom em loja parceira de produtos sustentáveis',  100, TRUE),
  ('r0000000-0000-4000-8000-000000000003', 'Voucher Transporte',      'Crédito de R$ 10 no transporte público',           200, TRUE),
  ('r0000000-0000-4000-8000-000000000004', 'Camiseta GO-ECO',         'Camiseta exclusiva feita com material reciclado',  300, TRUE),
  ('r0000000-0000-4000-8000-000000000005', 'Kit Sustentável',         'Caneca, ecobag e canudo reutilizável',             500, TRUE);

-- author_level tem que ser um dos níveis de src/lib/levels.js
-- (Bronze / Prata / Ouro / Platina / Eco Master), senão o selo perde o estilo.
-- Datas escalonadas para o feed não mostrar tudo como "há um minuto".
INSERT INTO posts
  (id, author_email, author_name, author_level, content, likes, likes_count,
   comments_count, waste_kg, waste_type, eco_point_name, created_date)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'ana.silva@goeco.com', 'Ana Silva', 'Platina',
   'Levei meu notebook antigo ao Ecoponto IFSP hoje. Só a bateria de lítio já evita a contaminação de milhares de litros de água. Vale muito a pena. #reciclagem #elixo',
   '["demo@goeco.com","bruno.costa@goeco.com","carla.mendes@goeco.com"]', 3, 2,
   2.30, 'Notebook', 'Ecoponto IFSP São Paulo', NOW() - INTERVAL 2 HOUR),

  ('b0000000-0000-4000-8000-000000000002', 'carla.mendes@goeco.com', 'Carla Mendes', 'Eco Master',
   'Fechamos o mutirão da empresa com 340 kg de eletrônicos destinados corretamente. Foram 62 monitores, 18 impressoras e 4 caixas de cabos. #logisticareversa',
   '["ana.silva@goeco.com","demo@goeco.com","diego.rocha@goeco.com","elisa.prado@goeco.com"]', 4, 0,
   340.00, 'Monitor', 'Ecoponto Santana', NOW() - INTERVAL 8 HOUR),

  ('b0000000-0000-4000-8000-000000000003', 'bruno.costa@goeco.com', 'Bruno Costa', 'Ouro',
   'Dica de segurança: antes de descartar um celular, faça a restauração de fábrica e remova o chip. Muita gente esquece e entrega o aparelho com tudo dentro. #dica #seguranca',
   '["ana.silva@goeco.com","felipe.araujo@goeco.com"]', 2, 1,
   NULL, NULL, NULL, NOW() - INTERVAL 1 DAY),

  ('b0000000-0000-4000-8000-000000000004', 'elisa.prado@goeco.com', 'Elisa Prado', 'Prata',
   'Os alunos do 9º ano trouxeram 47 pilhas e 12 carregadores velhos de casa. A turma adorou ver o total subindo no painel. Educação ambiental funciona. #escola',
   '["demo@goeco.com","ana.silva@goeco.com","gabriela.lima@goeco.com"]', 3, 1,
   3.80, 'Bateria', 'Ecoponto Pinheiros', NOW() - INTERVAL 2 DAY),

  ('b0000000-0000-4000-8000-000000000005', 'gabriela.lima@goeco.com', 'Gabriela Lima', 'Bronze',
   'Transformei placas de circuito antigas em quadros decorativos. O que era lixo virou arte. Quem quiser a técnica, é só chamar. #upcycling #design',
   '["elisa.prado@goeco.com"]', 1, 0,
   NULL, NULL, NULL, NOW() - INTERVAL 4 DAY),

  ('b0000000-0000-4000-8000-000000000006', 'demo@goeco.com', 'Usuário Demo', 'Prata',
   'Primeira vez usando a plataforma. Levei dois celulares antigos no Ecoponto Sé e ganhei 80 pontos. Muito mais fácil do que eu imaginava. #primeiravez',
   '["ana.silva@goeco.com","bruno.costa@goeco.com"]', 2, 0,
   0.45, 'Celular', 'Ecoponto Sé', NOW() - INTERVAL 6 DAY);

INSERT INTO comments (id, post_id, author_email, author_name, content, created_date) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Muito bom, Ana! Vou levar o meu na semana que vem.', NOW() - INTERVAL 1 HOUR),
  ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001',
   'bruno.costa@goeco.com', 'Bruno Costa', 'A bateria é sempre a parte mais crítica mesmo. Boa!', NOW() - INTERVAL 30 MINUTE),
  ('d0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003',
   'felipe.araujo@goeco.com', 'Felipe Araújo', 'Eu não sabia disso. Obrigado pelo alerta!', NOW() - INTERVAL 20 HOUR),
  ('d0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004',
   'ana.silva@goeco.com', 'Ana Silva', 'Parabéns pelo trabalho com a turma, Elisa!', NOW() - INTERVAL 1 DAY);

-- material_type e unit precisam bater com as listas de
-- MarketplaceFilters.jsx e CreateProductModal.jsx.
INSERT INTO products
  (id, title, description, material_type, quantity, unit, price, location, seller_email,
   seller_name, seller_type, seller_rating, verified, high_demand, status, created_date)
VALUES
  ('f0000000-0000-4000-8000-000000000001', 'Placas-mãe para recuperação',
   'Lote de 12 placas-mãe de desktop, retiradas de máquinas funcionais. Ideais para recuperação de componentes.',
   'Placas', 12, 'unidades', 180.00, 'São Paulo - SP',
   'bruno.costa@goeco.com', 'Bruno Costa', 'Pessoa Física', 4.80, TRUE, TRUE, 'Disponível', NOW() - INTERVAL 5 HOUR),

  ('f0000000-0000-4000-8000-000000000002', 'Sucata de cabos de cobre',
   'Cabos de rede e de energia já separados por tipo, prontos para reciclagem.',
   'Cabos', 8.5, 'kg', 95.00, 'Guarulhos - SP',
   'ana.silva@goeco.com', 'Ana Silva', 'Pessoa Física', 4.60, FALSE, FALSE, 'Disponível', NOW() - INTERVAL 1 DAY),

  ('f0000000-0000-4000-8000-000000000003', 'Monitores LCD 19 polegadas',
   'Seis monitores retirados de escritório. Quatro ligam normalmente, dois são para peças.',
   'Monitores', 6, 'unidades', 240.00, 'São Paulo - SP',
   'carla.mendes@goeco.com', 'Carla Mendes', 'Empresa', 5.00, TRUE, FALSE, 'Disponível', NOW() - INTERVAL 2 DAY),

  ('f0000000-0000-4000-8000-000000000004', 'Baterias de notebook usadas',
   'Vinte baterias de notebook para destinação correta. Não funcionam mais.',
   'Baterias', 20, 'unidades', 60.00, 'Osasco - SP',
   'diego.rocha@goeco.com', 'Diego Rocha', 'Empresa', 4.30, TRUE, TRUE, 'Disponível', NOW() - INTERVAL 3 DAY),

  ('f0000000-0000-4000-8000-000000000005', 'Celulares para desmonte',
   'Quinze aparelhos com tela quebrada. Placas e câmeras em bom estado.',
   'Celulares', 15, 'unidades', 320.00, 'São Paulo - SP',
   'diego.rocha@goeco.com', 'Diego Rocha', 'Empresa', 4.30, TRUE, FALSE, 'Disponível', NOW() - INTERVAL 6 DAY);

INSERT INTO follows (id, follower_email, following_email, created_date) VALUES
  ('50000000-0000-4000-8000-000000000001', 'demo@goeco.com',        'ana.silva@goeco.com',     NOW() - INTERVAL 20 DAY),
  ('50000000-0000-4000-8000-000000000002', 'demo@goeco.com',        'bruno.costa@goeco.com',   NOW() - INTERVAL 18 DAY),
  ('50000000-0000-4000-8000-000000000003', 'demo@goeco.com',        'carla.mendes@goeco.com',  NOW() - INTERVAL 15 DAY),
  ('50000000-0000-4000-8000-000000000004', 'demo@goeco.com',        'elisa.prado@goeco.com',   NOW() - INTERVAL 9 DAY),
  ('50000000-0000-4000-8000-000000000005', 'ana.silva@goeco.com',   'demo@goeco.com',          NOW() - INTERVAL 19 DAY),
  ('50000000-0000-4000-8000-000000000006', 'bruno.costa@goeco.com', 'demo@goeco.com',          NOW() - INTERVAL 12 DAY),
  ('50000000-0000-4000-8000-000000000007', 'elisa.prado@goeco.com', 'ana.silva@goeco.com',     NOW() - INTERVAL 7 DAY),
  ('50000000-0000-4000-8000-000000000008', 'felipe.araujo@goeco.com','bruno.costa@goeco.com',  NOW() - INTERVAL 5 DAY);

INSERT INTO conversations
  (id, participants, participant_names, last_message, last_message_date, is_group, created_date)
VALUES
  ('60000000-0000-4000-8000-000000000001',
   '["demo@goeco.com","ana.silva@goeco.com"]', '["Usuário Demo","Ana Silva"]',
   'Combinado! Te encontro lá sábado de manhã.', NOW() - INTERVAL 40 MINUTE, FALSE, NOW() - INTERVAL 3 DAY),
  ('60000000-0000-4000-8000-000000000002',
   '["demo@goeco.com","bruno.costa@goeco.com"]', '["Usuário Demo","Bruno Costa"]',
   'Tenho interesse nas placas-mãe. Ainda estão disponíveis?', NOW() - INTERVAL 4 HOUR, FALSE, NOW() - INTERVAL 4 HOUR);

INSERT INTO messages (id, conversation_id, sender_email, sender_name, content, created_date) VALUES
  ('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001',
   'ana.silva@goeco.com', 'Ana Silva', 'Oi! Vi que você também leva material no Ecoponto IFSP.', NOW() - INTERVAL 3 DAY),
  ('70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Oi Ana! Sim, fui lá pela primeira vez semana passada.', NOW() - INTERVAL 3 DAY + INTERVAL 10 MINUTE),
  ('70000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000001',
   'ana.silva@goeco.com', 'Ana Silva', 'Estou juntando um lote maior para levar sábado. Quer ir junto?', NOW() - INTERVAL 1 HOUR),
  ('70000000-0000-4000-8000-000000000004', '60000000-0000-4000-8000-000000000001',
   'demo@goeco.com', 'Usuário Demo', 'Combinado! Te encontro lá sábado de manhã.', NOW() - INTERVAL 40 MINUTE),
  ('70000000-0000-4000-8000-000000000005', '60000000-0000-4000-8000-000000000002',
   'demo@goeco.com', 'Usuário Demo', 'Tenho interesse nas placas-mãe. Ainda estão disponíveis?', NOW() - INTERVAL 4 HOUR);

-- type precisa ser like / comment / follow / challenge (Notifications.jsx)
INSERT INTO notifications (id, user_email, type, title, message, is_read, from_user, post_id, created_date) VALUES
  ('80000000-0000-4000-8000-000000000001', 'demo@goeco.com', 'like',
   'Curtida no seu post ❤️', 'Ana Silva curtiu sua publicação.', FALSE,
   'ana.silva@goeco.com', 'b0000000-0000-4000-8000-000000000006', NOW() - INTERVAL 25 MINUTE),
  ('80000000-0000-4000-8000-000000000002', 'demo@goeco.com', 'follow',
   'Novo seguidor!', 'Bruno Costa começou a te seguir. 👥', FALSE,
   'bruno.costa@goeco.com', NULL, NOW() - INTERVAL 3 HOUR),
  ('80000000-0000-4000-8000-000000000003', 'demo@goeco.com', 'challenge',
   'Desafio concluído 🎯', 'Você completou "Reciclador Frequente" e ganhou 200 pontos.', FALSE,
   NULL, NULL, NOW() - INTERVAL 1 DAY),
  ('80000000-0000-4000-8000-000000000004', 'demo@goeco.com', 'comment',
   'Novo comentário 💬', 'Bruno Costa: "A bateria é sempre a parte mais crítica mesmo. Boa!"', TRUE,
   'bruno.costa@goeco.com', 'b0000000-0000-4000-8000-000000000001', NOW() - INTERVAL 2 DAY),
  ('80000000-0000-4000-8000-000000000005', 'demo@goeco.com', 'like',
   'Curtida no seu post ❤️', 'Carla Mendes curtiu sua publicação.', TRUE,
   'carla.mendes@goeco.com', 'b0000000-0000-4000-8000-000000000006', NOW() - INTERVAL 5 DAY);

-- ============================================================
-- VERIFICAÇÃO
--
-- O resultado esperado é exatamente:
--   usuarios 8 | desafios 5 | ecopontos 5 | recompensas 5 | posts 6
--   comentarios 4 | produtos 5 | seguidores 8 | conversas 2
--   mensagens 5 | notificacoes 5
--
-- Números diferentes significam que algum INSERT falhou — role a aba
-- Output do Workbench para achar a linha em vermelho.
-- ============================================================

SELECT 'Banco GO-ECO criado com sucesso!' AS status;

SELECT 'usuarios' AS tabela, COUNT(*) AS registros FROM users
UNION ALL SELECT 'desafios',    COUNT(*) FROM challenges
UNION ALL SELECT 'ecopontos',   COUNT(*) FROM ecopoints
UNION ALL SELECT 'recompensas', COUNT(*) FROM reward_items
UNION ALL SELECT 'posts',       COUNT(*) FROM posts
UNION ALL SELECT 'comentarios', COUNT(*) FROM comments
UNION ALL SELECT 'produtos',    COUNT(*) FROM products
UNION ALL SELECT 'seguidores',  COUNT(*) FROM follows
UNION ALL SELECT 'conversas',   COUNT(*) FROM conversations
UNION ALL SELECT 'mensagens',   COUNT(*) FROM messages
UNION ALL SELECT 'notificacoes',COUNT(*) FROM notifications;
