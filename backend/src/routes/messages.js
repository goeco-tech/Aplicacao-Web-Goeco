const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/messages?conversation_id=X&sort=created_date&limit=100
router.get('/', auth, async (req, res) => {
  const { conversation_id, sort = 'created_date' } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    const where = conversation_id ? 'WHERE m.conversation_id = ?' : '';
    const params = conversation_id ? [conversation_id] : [];
    const desc = sort.startsWith('-');
    const field = sort.replace(/^-/, '');
    const rows = await db.query(
      `SELECT m.*, u.full_name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m LEFT JOIN users u ON m.sender_email = u.email
       ${where} ORDER BY m.${field} ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/messages
router.post('/', auth, async (req, res) => {
  const { conversation_id, content } = req.body;
  if (!conversation_id || !content)
    return res.status(400).json({ error: 'conversation_id e content são obrigatórios' });
  try {
    const message = await db.insert('messages', {
      conversation_id,
      sender_email: req.user.email,
      content,
    });
    await db.query('UPDATE conversations SET last_message = ? WHERE id = ?', [content, conversation_id]);
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
