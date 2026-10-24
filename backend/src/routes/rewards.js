const router = require('express').Router();
const { falhaInterna } = require('../erro');
const db = require('../db');

// GET /api/rewards?available=true
router.get('/', async (req, res) => {
  try {
    const where = req.query.available !== undefined ? 'WHERE disponivel = ?' : '';
    const params = req.query.available !== undefined ? [req.query.available === 'true'] : [];
    res.json(await db.buscar('recompensas', `${where} ORDER BY custo_pontos ASC`, params));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

module.exports = router;
