const db = require('./db');

// Conversas são privadas: só quem está em `participantes` pode ler ou
// escrever nelas. A regra fica aqui para messages.js e conversations.js
// usarem a mesma checagem.
async function participaDaConversa(conversaId, email) {
  if (typeof conversaId !== 'string' || !conversaId) return false;
  const rows = await db.query(
    'SELECT 1 FROM conversas WHERE id = ? AND participantes @> to_jsonb(?::text)',
    [conversaId, email]
  );
  return rows.length > 0;
}

module.exports = { participaDaConversa };
