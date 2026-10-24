const router = require('express').Router();
const { falhaInterna } = require('../erro');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const cfg = require('../config');
const { perguntar } = require('../gemini');

router.use(auth, admin);

const MODELO_VALIDO = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,60}$/;

async function estado() {
  const { chave, origem } = await cfg.chaveGemini();
  return {
    configured: !!chave,
    source: origem, // 'admin' | 'ambiente' | null
    // Só os 4 últimos caracteres: a chave inteira nunca volta para o navegador.
    last4: chave ? chave.slice(-4) : null,
    model: await cfg.modeloGemini(),
  };
}

// GET /api/admin/llm
router.get('/llm', async (req, res) => {
  try {
    res.json(await estado());
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// PUT /api/admin/llm  { api_key?, model? }
router.put('/llm', async (req, res) => {
  const { api_key, model } = req.body;
  // Valida os dois antes de gravar qualquer um: senão uma chave nova com um
  // modelo inválido era salva e o admin recebia "inválido" achando que nada mudou.
  const k = api_key !== undefined ? String(api_key).trim() : undefined;
  const m = model !== undefined ? String(model).trim() : undefined;
  if (k !== undefined && (k.length < 20 || k.length > 200 || /\s/.test(k)))
    return res.status(400).json({ error: 'Chave inválida' });
  if (m !== undefined && !MODELO_VALIDO.test(m))
    return res.status(400).json({ error: 'Nome de modelo inválido' });
  try {
    if (k !== undefined) await cfg.gravar('gemini_api_key', k);
    if (m !== undefined) await cfg.gravar('gemini_model', m);
    res.json(await estado());
  } catch (err) {
    console.error('admin/llm PUT', err.message);
    res.status(500).json({ error: 'Não foi possível salvar. A migração do banco foi aplicada?' });
  }
});

// DELETE /api/admin/llm — remove a chave salva pelo admin (volta à variável de ambiente, se houver)
router.delete('/llm', async (req, res) => {
  try {
    await cfg.remover('gemini_api_key');
    res.json(await estado());
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/admin/llm/test — faz uma pergunta mínima ao Gemini com a chave atual
router.post('/llm/test', async (req, res) => {
  const { chave } = await cfg.chaveGemini();
  if (!chave) return res.status(400).json({ ok: false, error: 'Nenhuma chave configurada' });
  try {
    const r = await perguntar({
      chave,
      modelo: await cfg.modeloGemini(),
      prompt: 'Responda apenas com a palavra: ok',
      // Folga para modelos que gastam tokens raciocinando antes de responder;
      // com 16, o teste acusava falha mesmo com a chave funcionando.
      maxTokens: 256,
    });
    if (!r.ok) return res.json({ ok: false, error: r.motivo });
    res.json({ ok: true });
  } catch {
    res.json({ ok: false, error: 'Não foi possível contatar o Gemini' });
  }
});

module.exports = router;
