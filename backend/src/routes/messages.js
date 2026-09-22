const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/messages?conversation_id=X&limit=100
router.get('/', auth, async (req, res) => {
  const { conversation_id, sort = 'created_date' } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    const where = conversation_id ? 'WHERE conversa_id = ?' : '';
    const params = conversation_id ? [conversation_id] : [];
    const desc = sort.startsWith('-');
    res.json(await db.buscar(
      'mensagens',
      `${where} ORDER BY data_criacao ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    ));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages
router.post('/', auth, async (req, res) => {
  const { conversation_id, content, sender_name } = req.body;
  if (!conversation_id || !content)
    return res.status(400).json({ error: 'conversation_id e content são obrigatórios' });
  try {
    const mensagem = await db.insert('mensagens', {
      conversation_id,
      sender_email: req.user.email,
      sender_name: sender_name || null,
      content,
    });
    await db.query(
      'UPDATE conversas SET ultima_mensagem = ?, data_ultima_mensagem = ? WHERE id = ?',
      [content, db.agora(), conversation_id]
    );
    res.status(201).json(mensagem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
