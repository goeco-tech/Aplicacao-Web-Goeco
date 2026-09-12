-- ============================================================
-- GOECO - Script de criação do banco de dados PostgreSQL
-- Execute este script no pgAdmin 4: Query Tool > Run (F5)
-- ============================================================

-- Cria o banco (rode isso separado se necessário)
-- CREATE DATABASE goeco;

-- Habilita extensão para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABELAS
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  bio TEXT DEFAULT '',
  avatar_url TEXT,
  banner_url TEXT,
  points INTEGER DEFAULT 0,
  total_discards INTEGER DEFAULT 0,
  total_weight_kg NUMERIC(10,2) DEFAULT 0,
  co2_saved_kg NUMERIC(10,2) DEFAULT 0,
  created_date TIMESTAMP DEFAULT NOW(),
  updated_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  author_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image_url TEXT,
  likes TEXT[] DEFAULT '{}',
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_date TIMESTAMP DEFAULT NOW(),
  updated_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  author_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT TRUE,
  points INTEGER DEFAULT 0,
  type VARCHAR(100),
  deadline TIMESTAMP,
  target_count INTEGER DEFAULT 1,
  created_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ecopoints (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  lat NUMERIC(10,6),
  lng NUMERIC(10,6),
  active BOOLEAN DEFAULT TRUE,
  materials TEXT[] DEFAULT '{}',
  phone VARCHAR(50),
  hours VARCHAR(100),
  created_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  following_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  created_date TIMESTAMP DEFAULT NOW(),
  UNIQUE(follower_email, following_email)
);

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  participants TEXT[] NOT NULL,
  last_message TEXT,
  created_date TIMESTAMP DEFAULT NOW(),
  updated_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT FALSE,
  from_email VARCHAR(255),
  post_id UUID,
  created_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  price NUMERIC(10,2) DEFAULT 0,
  images TEXT[] DEFAULT '{}',
  seller_email VARCHAR(255) REFERENCES users(email) ON DELETE CASCADE,
  category VARCHAR(100),
  condition VARCHAR(50),
  created_date TIMESTAMP DEFAULT NOW(),
  updated_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reward_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL DEFAULT 0,
  available BOOLEAN DEFAULT TRUE,
  image_url TEXT,
  category VARCHAR(100),
  created_date TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- DADOS DE EXEMPLO
-- ============================================================

-- Usuário demo (senha: 123456)
INSERT INTO users (email, password_hash, full_name, display_name, bio, points)
VALUES (
  'demo@goeco.com',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Usuário Demo',
  'Demo GO-ECO',
  'Apaixonado por sustentabilidade e tecnologia verde.',
  150
) ON CONFLICT (email) DO NOTHING;

-- Desafios
INSERT INTO challenges (title, description, active, points, type, target_count) VALUES
('Primeiro Descarte', 'Realize seu primeiro descarte de eletrônico em um ecoponto', TRUE, 50, 'descarte', 1),
('Reciclador Frequente', 'Realize 5 descartes em um mês', TRUE, 200, 'descarte', 5),
('Influenciador Verde', 'Publique 3 posts sobre reciclagem na comunidade', TRUE, 100, 'post', 3),
('Construtor de Rede', 'Siga 10 outros usuários da plataforma', TRUE, 75, 'social', 10),
('Mestre do Descarte', 'Descarte 10 kg de eletrônicos', TRUE, 500, 'peso', 10)
ON CONFLICT DO NOTHING;

-- Ecopontos
INSERT INTO ecopoints (name, address, lat, lng, active, materials, phone, hours) VALUES
('Ecoponto Centro', 'Rua das Flores, 100 - Centro', -23.5505, -46.6333, TRUE, ARRAY['Celular','Computador','Tablet','Bateria'], '(11) 1234-5678', 'Seg-Sex 8h-18h'),
('Ecoponto Norte', 'Av. Norte, 500 - Bairro Norte', -23.5300, -46.6200, TRUE, ARRAY['TV','Monitor','Notebook','Cabo'], '(11) 8765-4321', 'Seg-Sab 9h-17h'),
('Ecoponto Shopping', 'Shopping Center - Piso L2', -23.5600, -46.6500, TRUE, ARRAY['Celular','Carregador','Fone de ouvido'], NULL, 'Todos os dias 10h-22h'),
('Ecoponto IFSP', 'IFSP - Campus São Paulo', -23.5489, -46.6388, TRUE, ARRAY['Computador','Impressora','HD','Memória RAM'], '(11) 3775-4502', 'Seg-Sex 7h-22h')
ON CONFLICT DO NOTHING;

-- Recompensas
INSERT INTO reward_items (title, description, points_cost, available, category) VALUES
('Desconto 10% Loja Verde', 'Cupom de desconto em loja parceira de produtos sustentáveis', 100, TRUE, 'Desconto'),
('Camiseta GO-ECO', 'Camiseta exclusiva da plataforma GO-ECO em material reciclado', 300, TRUE, 'Brinde'),
('Voucher Transporte', 'Crédito de R$10 em transporte público', 200, TRUE, 'Vale'),
('Kit Sustentável', 'Kit com caneca, ecobag e canudo reutilizável', 500, TRUE, 'Brinde'),
('Certificado Digital', 'Certificado de reciclador responsável', 50, TRUE, 'Digital')
ON CONFLICT DO NOTHING;

-- ============================================================
-- ÍNDICES PARA PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_email);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_date DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_email);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_email);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_email);
CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_email);

-- ============================================================
-- VERIFICAÇÃO
-- ============================================================

SELECT 'Banco GOECO criado com sucesso!' AS status;
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
