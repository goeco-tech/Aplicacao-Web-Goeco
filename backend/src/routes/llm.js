const router = require('express').Router();
const auth = require('../middleware/auth');

const MODELO = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';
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
// A chave fica em ANTHROPIC_API_KEY (sem prefixo VITE_, nunca vai para o navegador).
router.post('/', auth, async (req, res) => {
  const { prompt } = req.body;
  if (typeof prompt !== 'string' || !prompt.trim())
    return res.status(400).json({ error: 'prompt é obrigatório' });
  if (prompt.length > MAX_PROMPT)
    return res.status(413).json({ error: 'prompt muito longo' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Assistente não configurado' });

  if (!dentroDoLimite(req.user.id))
    return res.status(429).json({ error: 'Muitas mensagens. Aguarde um minuto.' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error('Anthropic', r.status, data?.error?.message);
      return res.status(502).json({ error: 'Falha ao consultar o assistente' });
    }
    res.json({ text: data.content?.[0]?.text || '' });
  } catch (err) {
    console.error('LLM', err.message);
    res.status(502).json({ error: 'Falha ao consultar o assistente' });
  }
});

module.exports = router;
