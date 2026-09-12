const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/conversations
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM conversations WHERE $1 = ANY(participants) ORDER BY updated_date DESC LIMIT 50`,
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
  if (!participants || !Array.isArray(participants))
    return res.status(400).json({ error: 'participants deve ser um array' });
  try {
    const { rows } = await db.query(
      `INSERT INTO conversations (participants, last_message) VALUES ($1,$2) RETURNING *`,
      [participants, last_message || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/conversations/:id
router.put('/:id', auth, async (req, res) => {
  const { last_message } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE conversations SET last_message=$1, updated_date=NOW() WHERE id=$2 RETURNING *`,
      [last_message, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/conversations/:id/messages
router.get('/:id/messages', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT m.*, u.full_name as sender_name, u.avatar_url as sender_avatar
       FROM messages m LEFT JOIN users u ON m.sender_email = u.email
       WHERE m.conversation_id=$1 ORDER BY m.created_date ASC LIMIT 100`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations/:id/messages
router.post('/:id/messages', auth, async (req, res) => {
  const { content, sender_email } = req.body;
  if (!content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const { rows } = await db.query(
      `INSERT INTO messages (conversation_id, sender_email, content) VALUES ($1,$2,$3) RETURNING *`,
      [req.params.id, sender_email || req.user.email, content]
    );
    await db.query(
      `UPDATE conversations SET last_message=$1, updated_date=NOW() WHERE id=$2`,
      [content, req.params.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
