const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const { participaDaConversa } = require('../acesso');

// Respondemos 404 (e não 403) a quem não participa, para não confirmar
// que uma conversa com aquele id existe.
const NAO_ENCONTRADA = { error: 'Conversa não encontrada' };

// GET /api/messages?conversation_id=X&limit=100
router.get('/', auth, async (req, res) => {
  const { conversation_id, sort = 'created_date' } = req.query;
  // Sem o id, a consulta não teria filtro e devolveria as mensagens de todo mundo.
  if (!conversation_id) return res.status(400).json({ error: 'conversation_id é obrigatório' });
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    if (!(await participaDaConversa(conversation_id, req.user.email)))
      return res.status(404).json(NAO_ENCONTRADA);
    const desc = sort.startsWith('-');
    res.json(await db.buscar(
      'mensagens',
      `WHERE conversa_id = ? ORDER BY data_criacao ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      [conversation_id]
    ));
  } catch (err) {
    console.error('GET /messages', err.message);
    res.status(500).json({ error: 'Não foi possível carregar as mensagens' });
  }
});

// POST /api/messages
router.post('/', auth, async (req, res) => {
  const { conversation_id, content } = req.body;
  if (!conversation_id || !content)
    return res.status(400).json({ error: 'conversation_id e content são obrigatórios' });
  try {
    if (!(await participaDaConversa(conversation_id, req.user.email)))
      return res.status(404).json(NAO_ENCONTRADA);
    // O nome de quem envia vem do cadastro, como o e-mail vem do token.
    const [remetente] = await db.query('SELECT nome_completo FROM usuarios WHERE id = ?', [req.user.id]);
    const mensagem = await db.insert('mensagens', {
      conversation_id,
      sender_email: req.user.email,
      sender_name: remetente?.nome_completo || null,
      content,
    });
    await db.query(
      'UPDATE conversas SET ultima_mensagem = ?, data_ultima_mensagem = ? WHERE id = ?',
      [content, db.agora(), conversation_id]
    );
    res.status(201).json(mensagem);
  } catch (err) {
    console.error('POST /messages', err.message);
    res.status(500).json({ error: 'Não foi possível enviar a mensagem' });
  }
});

module.exports = router;
