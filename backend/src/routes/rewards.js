const router = require('express').Router();
const db = require('../db');

// GET /api/rewards?available=true
router.get('/', async (req, res) => {
  const { available } = req.query;
  try {
    let q = 'SELECT * FROM reward_items';
    const params = [];
    if (available !== undefined) {
      params.push(available === 'true');
      q += ` WHERE available=$1`;
    }
    q += ' ORDER BY points_cost ASC';
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
