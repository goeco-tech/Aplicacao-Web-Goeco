const router = require('express').Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// GET /api/users?sort=-points&limit=20
router.get('/', async (req, res) => {
  const { sort = '-points', limit = 50, email } = req.query;
  try {
    const desc = sort.startsWith('-');
    const field = sort.replace(/^-/, '');
    const allowed = ['points', 'full_name', 'created_date', 'total_discards'];
    const orderField = allowed.includes(field) ? field : 'points';
    const orderDir = desc ? 'DESC' : 'ASC';

    let query = `SELECT id,email,full_name,display_name,bio,avatar_url,banner_url,points,total_discards,total_weight_kg,co2_saved_kg,created_date FROM users`;
    const params = [];
    if (email) {
      params.push(email);
      query += ` WHERE email=$${params.length}`;
    }
    query += ` ORDER BY ${orderField} ${orderDir} LIMIT $${params.length + 1}`;
    params.push(parseInt(limit) || 50);

    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id,email,full_name,display_name,bio,avatar_url,banner_url,points,total_discards,total_weight_kg,co2_saved_kg,created_date FROM users WHERE id=$1 OR email=$1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
