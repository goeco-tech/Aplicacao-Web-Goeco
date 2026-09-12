const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/follows?follower_email=x&following_email=y
router.get('/', async (req, res) => {
  const { follower_email, following_email } = req.query;
  try {
    const conditions = [];
    const params = [];
    if (follower_email) { params.push(follower_email); conditions.push(`follower_email=$${params.length}`); }
    if (following_email) { params.push(following_email); conditions.push(`following_email=$${params.length}`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(`SELECT * FROM follows ${where} ORDER BY created_date DESC`, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/follows
router.post('/', auth, async (req, res) => {
  const { follower_email, following_email } = req.body;
  if (!follower_email || !following_email)
    return res.status(400).json({ error: 'follower_email e following_email são obrigatórios' });
  try {
    const { rows } = await db.query(
      `INSERT INTO follows (follower_email, following_email) VALUES ($1,$2)
       ON CONFLICT (follower_email, following_email) DO NOTHING RETURNING *`,
      [follower_email, following_email]
    );
    res.status(201).json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/follows/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM follows WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
