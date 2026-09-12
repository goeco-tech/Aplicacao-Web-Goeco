const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/notifications?user_email=x&read=false
router.get('/', auth, async (req, res) => {
  const { user_email, read } = req.query;
  try {
    const conditions = [`user_email=$1`];
    const params = [user_email || req.user.email];
    if (read !== undefined) {
      params.push(read === 'true');
      conditions.push(`read=$${params.length}`);
    }
    const { rows } = await db.query(
      `SELECT * FROM notifications WHERE ${conditions.join(' AND ')} ORDER BY created_date DESC LIMIT 50`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notifications
router.post('/', auth, async (req, res) => {
  const { user_email, type, message, from_email, post_id } = req.body;
  if (!user_email || !type) return res.status(400).json({ error: 'user_email e type são obrigatórios' });
  try {
    const { rows } = await db.query(
      `INSERT INTO notifications (user_email, type, message, from_email, post_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [user_email, type, message || null, from_email || null, post_id || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id
router.put('/:id', auth, async (req, res) => {
  const { read } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE notifications SET read=$1 WHERE id=$2 AND user_email=$3 RETURNING *`,
      [read, req.params.id, req.user.email]
    );
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', auth, async (req, res) => {
  try {
    await db.query(`UPDATE notifications SET read=TRUE WHERE user_email=$1`, [req.user.email]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
