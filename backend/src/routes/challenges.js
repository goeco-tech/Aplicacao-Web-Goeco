const router = require('express').Router();
const db = require('../db');

// GET /api/challenges?active=true
router.get('/', async (req, res) => {
  try {
    const where = req.query.active !== undefined ? 'WHERE ativo = ?' : '';
    const params = req.query.active !== undefined ? [req.query.active === 'true'] : [];
    res.json(await db.buscar('desafios', `${where} ORDER BY pontos_recompensa ASC`, params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
