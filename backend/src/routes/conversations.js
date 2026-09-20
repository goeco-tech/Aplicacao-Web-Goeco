const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/conversations — as do usuário logado
router.get('/', auth, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT * FROM conversations
       WHERE JSON_CONTAINS(participants, JSON_QUOTE(?))
       ORDER BY last_message_date DESC LIMIT 50`,
      [req.user.email]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations
router.post('/', auth, async (req, res) => {
  const { participants, participant_names, last_message, is_group, group_name } = req.body;
  if (!Array.isArray(participants) || !participants.length)
    return res.status(400).json({ error: 'participants deve ser um array não vazio' });
  try {
    const conversa = await db.insert('conversations', {
      participants: JSON.stringify(participants),
      participant_names: JSON.stringify(participant_names || []),
      last_message: last_message || null,
      last_message_date: db.agora(),
      is_group: is_group ? 1 : 0,
      group_name: group_name || null,
    });
    res.status(201).json(conversa);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/conversations/:id
router.put('/:id', auth, async (req, res) => {
  try {
    await db.query(
      'UPDATE conversations SET last_message = ?, last_message_date = ? WHERE id = ?',
      [req.body.last_message ?? null, db.agora(), req.params.id]
    );
    const rows = await db.query('SELECT * FROM conversations WHERE id = ?', [req.params.id]);
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
