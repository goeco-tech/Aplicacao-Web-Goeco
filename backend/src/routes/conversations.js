const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/conversations — as do usuário logado
router.get('/', auth, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT * FROM conversations
       WHERE JSON_CONTAINS(participants, JSON_QUOTE(?))
       ORDER BY updated_date DESC LIMIT 50`,
      [req.user.email]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations
router.post('/', auth, async (req, res) => {
  const { participants, last_message } = req.body;
  if (!Array.isArray(participants) || !participants.length)
    return res.status(400).json({ error: 'participants deve ser um array não vazio' });
  try {
    const conv = await db.insert('conversations', {
      participants: JSON.stringify(participants),
      last_message: last_message || null,
    });
    res.status(201).json(conv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/conversations/:id
router.put('/:id', auth, async (req, res) => {
  try {
    await db.query('UPDATE conversations SET last_message = ? WHERE id = ?', [
      req.body.last_message ?? null, req.params.id,
    ]);
    const rows = await db.query('SELECT * FROM conversations WHERE id = ?', [req.params.id]);
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/conversations/:id/messages
router.get('/:id/messages', auth, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT m.*, u.full_name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m LEFT JOIN users u ON m.sender_email = u.email
       WHERE m.conversation_id = ? ORDER BY m.created_date ASC LIMIT 100`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations/:id/messages
router.post('/:id/messages', auth, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const message = await db.insert('messages', {
      conversation_id: req.params.id,
      sender_email: req.user.email,
      content,
    });
    await db.query('UPDATE conversations SET last_message = ? WHERE id = ?', [
      content, req.params.id,
    ]);
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
