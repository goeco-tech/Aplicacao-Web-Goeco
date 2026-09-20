const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

const CAMPOS = [
  'title', 'description', 'material_type', 'quantity', 'unit', 'price',
  'location', 'image_url', 'seller_type', 'seller_rating', 'verified',
  'high_demand', 'status',
];

// GET /api/products?seller_email=x&limit=100
router.get('/', async (req, res) => {
  const { seller_email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    const where = seller_email ? 'WHERE seller_email = ?' : '';
    const params = seller_email ? [seller_email] : [];
    const rows = await db.query(
      `SELECT * FROM products ${where} ORDER BY created_date DESC LIMIT ${limit}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const rows = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products
router.post('/', auth, async (req, res) => {
  if (!req.body.title) return res.status(400).json({ error: 'title é obrigatório' });
  try {
    const dados = { seller_email: req.user.email, seller_name: req.body.seller_name || null };
    for (const campo of CAMPOS) {
      if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
    }
    res.status(201).json(await db.insert('products', dados));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ? AND seller_email = ?', [
      req.params.id, req.user.email,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
