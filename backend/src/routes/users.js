const router = require('express').Router();
const db = require('../db');

const PUBLIC_FIELDS =
  'id, email, full_name, display_name, bio, avatar_url, banner_url, seller_type, points, total_discards, total_weight_kg, co2_saved_kg, created_date';

const SORTABLE = ['points', 'full_name', 'created_date', 'total_discards'];

// GET /api/users?sort=-points&limit=20&email=x
router.get('/', async (req, res) => {
  const { sort = '-points', email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 500);
  try {
    const desc = sort.startsWith('-');
    const field = sort.replace(/^-/, '');
    const orderBy = SORTABLE.includes(field) ? field : 'points';

    const where = email ? 'WHERE email = ?' : '';
    const params = email ? [email] : [];

    const rows = await db.query(
      `SELECT ${PUBLIC_FIELDS} FROM users ${where}
       ORDER BY ${orderBy} ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/:id  (aceita id ou email)
router.get('/:id', async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ? OR email = ?`,
      [req.params.id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
