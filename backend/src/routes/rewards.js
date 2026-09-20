const router = require('express').Router();
const db = require('../db');

// GET /api/rewards?available=true
router.get('/', async (req, res) => {
  try {
    const where = req.query.available !== undefined ? 'WHERE available = ?' : '';
    const params = req.query.available !== undefined ? [req.query.available === 'true' ? 1 : 0] : [];
    const rows = await db.query(
      `SELECT * FROM reward_items ${where} ORDER BY points_cost ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
