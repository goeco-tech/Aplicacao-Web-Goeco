const router = require('express').Router();
const auth = require('../middleware/auth');
const cfg = require('../config');
const { perguntar } = require('../gemini');

const MAX_PROMPT = 8000;

// Limite simples por usuário (melhor esforço: em serverless cada instância tem
// a própria memória, então isso freia abuso casual, não é um limite rígido).
const JANELA_MS = 60 * 1000;
const MAX_POR_JANELA = 15;
const usos = new Map();

function dentroDoLimite(chave) {
  const agora = Date.now();
  const recentes = (usos.get(chave) || []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAX_POR_JANELA) {
    usos.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  usos.set(chave, recentes);
  return true;
}

// POST /api/llm  { prompt } -> { text }
// A chave vem da tela de admin (tabela configuracoes) ou de GEMINI_API_KEY.
// Nunca vai para o navegador.
router.post('/', auth, async (req, res) => {
  const { prompt } = req.body;
  if (typeof prompt !== 'string' || !prompt.trim())
    return res.status(400).json({ error: 'prompt é obrigatório' });
  if (prompt.length > MAX_PROMPT)
    return res.status(413).json({ error: 'prompt muito longo' });

  const { chave } = await cfg.chaveGemini();
  if (!chave) return res.status(503).json({ error: 'Assistente não configurado' });

  if (!dentroDoLimite(req.user.id))
    return res.status(429).json({ error: 'Muitas mensagens. Aguarde um minuto.' });

  try {
    const r = await perguntar({ chave, modelo: await cfg.modeloGemini(), prompt });
    if (!r.ok) {
      console.error('Gemini', r.status, r.motivo);
      return res.status(502).json({ error: 'Falha ao consultar o assistente' });
    }
    res.json({ text: r.text });
  } catch (err) {
    console.error('LLM', err.message);
    res.status(502).json({ error: 'Falha ao consultar o assistente' });
  }
});

module.exports = router;
