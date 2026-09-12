const router = require('express').Router();
const db = require('../db');

// GET /api/challenges?active=true
router.get('/', async (req, res) => {
  const { active } = req.query;
  try {
    let q = 'SELECT * FROM challenges';
    const params = [];
    if (active !== undefined) {
      params.push(active === 'true');
      q += ` WHERE active=$1`;
    }
    q += ' ORDER BY created_date DESC';
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
