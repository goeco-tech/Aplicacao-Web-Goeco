const db = require('./db');

// Configurações editáveis pelo admin (tabela `configuracoes`), com cache curto
// para não consultar o banco a cada mensagem do chat.
const TTL_MS = 30 * 1000;
const cache = new Map();

async function ler(chave) {
  const hit = cache.get(chave);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v;
  try {
    const rows = await db.query('SELECT valor FROM configuracoes WHERE chave = ?', [chave]);
    const v = rows[0]?.valor ?? null;
    cache.set(chave, { v, t: Date.now() });
    return v;
  } catch {
    // Tabela ainda não migrada ou banco instável: cai na variável de ambiente.
    // Não guarda em cache — senão uma falha passageira faria o chat dizer
    // "não configurado" por 30 s mesmo com a chave salva.
    return null;
  }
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

// gemini-2.5-flash já responde 404 ("no longer available to new users"), e o
// Google renomeia os modelos com frequência. O alias -latest acompanha a
// versão atual sem precisar mexer no código.
const MODELO_PADRAO = 'gemini-flash-lite-latest';

async function modeloGemini() {
  return (await ler('gemini_model')) || process.env.GEMINI_MODEL || MODELO_PADRAO;
}

module.exports = { gravar, remover, chaveGemini, modeloGemini };
