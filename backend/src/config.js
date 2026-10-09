const db = require('./db');

// Configurações editáveis pelo admin (tabela `configuracoes`), com cache curto
// para não consultar o banco a cada mensagem do chat.
const TTL_MS = 30 * 1000;
const cache = new Map();

async function ler(chave) {
  const hit = cache.get(chave);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v;
  let v = null;
  try {
    const rows = await db.query('SELECT valor FROM configuracoes WHERE chave = ?', [chave]);
    v = rows[0]?.valor ?? null;
  } catch {
    // Tabela ainda não migrada: cai no valor das variáveis de ambiente.
  }
  cache.set(chave, { v, t: Date.now() });
  return v;
}

async function gravar(chave, valor) {
  await db.query(
    `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
     ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, data_atualizacao = NOW()`,
    [chave, valor]
  );
  cache.delete(chave);
}

async function remover(chave) {
  await db.query('DELETE FROM configuracoes WHERE chave = ?', [chave]);
  cache.delete(chave);
}

// Banco primeiro (o que o admin definiu na tela), variável de ambiente como reserva.
async function chaveGemini() {
  const doBanco = await ler('gemini_api_key');
  if (doBanco) return { chave: doBanco, origem: 'admin' };
  if (process.env.GEMINI_API_KEY) return { chave: process.env.GEMINI_API_KEY, origem: 'ambiente' };
  return { chave: null, origem: null };
}

async function modeloGemini() {
  return (await ler('gemini_model')) || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
}

module.exports = { gravar, remover, chaveGemini, modeloGemini };
