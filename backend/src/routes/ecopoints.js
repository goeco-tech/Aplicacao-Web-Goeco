const router = require('express').Router();
const db = require('../db');

// GET /api/ecopoints?active=true&limit=100
router.get('/', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    const where = req.query.active !== undefined ? 'WHERE ativo = ?' : '';
    const params = req.query.active !== undefined ? [req.query.active === 'true' ? 1 : 0] : [];
    res.json(await db.buscar('ecopontos', `${where} ORDER BY nome ASC LIMIT ${limit}`, params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ecopoints/:id
router.get('/:id', async (req, res) => {
  try {
    const rows = await db.buscar('ecopontos', 'WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Ecoponto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
