const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/products?seller_email=x&limit=100
router.get('/', async (req, res) => {
  const { seller_email, limit = 100 } = req.query;
  try {
    let q = `SELECT p.*, u.full_name as seller_name, u.avatar_url as seller_avatar
             FROM products p LEFT JOIN users u ON p.seller_email = u.email`;
    const params = [];
    if (seller_email) {
      params.push(seller_email);
      q += ` WHERE p.seller_email=$${params.length}`;
    }
    params.push(parseInt(limit) || 100);
    q += ` ORDER BY p.created_date DESC LIMIT $${params.length}`;
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, u.full_name as seller_name, u.avatar_url as seller_avatar
       FROM products p LEFT JOIN users u ON p.seller_email = u.email
       WHERE p.id=$1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products
router.post('/', auth, async (req, res) => {
  const { title, description, price, images, category, condition } = req.body;
  if (!title) return res.status(400).json({ error: 'title é obrigatório' });
  try {
    const { rows } = await db.query(
      `INSERT INTO products (title, description, price, images, seller_email, category, condition)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [title, description || null, price || 0, images || [], req.user.email, category || null, condition || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id=$1 AND seller_email=$2', [req.params.id, req.user.email]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
