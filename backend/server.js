require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rotas
app.use('/api/auth',          require('./src/routes/auth'));
app.use('/api/users',         require('./src/routes/users'));
app.use('/api/posts',         require('./src/routes/posts'));
app.use('/api/comments',      require('./src/routes/comments'));
app.use('/api/follows',       require('./src/routes/follows'));
app.use('/api/conversations', require('./src/routes/conversations'));
app.use('/api/messages',      require('./src/routes/messages'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/products',      require('./src/routes/products'));
app.use('/api/challenges',    require('./src/routes/challenges'));
app.use('/api/ecopoints',     require('./src/routes/ecopoints'));
app.use('/api/rewards',       require('./src/routes/rewards'));
app.use('/api/discards',      require('./src/routes/discards'));
app.use('/api/bin',           require('./src/routes/bin'));
app.use('/api/llm',           require('./src/routes/llm'));
app.use('/api/admin',         require('./src/routes/admin'));
app.use('/api/keepalive',     require('./src/routes/keepalive'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// Na Vercel o app é exportado e atendido por api/index.js; o listen só roda
// quando o arquivo é executado direto (npm start / npm run dev).
if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`✅ GO-ECO Backend rodando em http://localhost:${PORT}`);
    console.log(`📋 Health: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
