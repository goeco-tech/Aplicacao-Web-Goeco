const router = require('express').Router();
const db = require('../db');

// GET /api/challenges?active=true
router.get('/', async (req, res) => {
  try {
    const where = req.query.active !== undefined ? 'WHERE active = ?' : '';
    const params = req.query.active !== undefined ? [req.query.active === 'true' ? 1 : 0] : [];
    const rows = await db.query(
      `SELECT * FROM challenges ${where} ORDER BY points_reward ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
