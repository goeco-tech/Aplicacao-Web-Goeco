const router = require('express').Router();
const db = require('../db');

// GET /api/ecopoints?active=true&limit=100
router.get('/', async (req, res) => {
  const { active, limit = 100 } = req.query;
  try {
    let q = 'SELECT * FROM ecopoints';
    const params = [];
    if (active !== undefined) {
      params.push(active === 'true');
      q += ` WHERE active=$1`;
    }
    params.push(parseInt(limit) || 100);
    q += ` ORDER BY created_date DESC LIMIT $${params.length}`;
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ecopoints/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM ecopoints WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Ecoponto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
