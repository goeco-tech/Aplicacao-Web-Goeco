const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// A coluna é `cond` porque `condition` é palavra reservada no MySQL;
// a API devolve `condition` para manter o contrato com o frontend.
const PRODUCT_SELECT = `SELECT p.id, p.title, p.description, p.price, p.images,
                               p.seller_email, p.category, p.cond AS \`condition\`,
                               p.created_date, p.updated_date,
                               u.full_name AS seller_name, u.avatar_url AS seller_avatar
                        FROM products p LEFT JOIN users u ON p.seller_email = u.email`;

// GET /api/products?seller_email=x&limit=100
router.get('/', async (req, res) => {
  const { seller_email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 100, 200);
  try {
    const where = seller_email ? 'WHERE p.seller_email = ?' : '';
    const params = seller_email ? [seller_email] : [];
    const rows = await db.query(
      `${PRODUCT_SELECT} ${where} ORDER BY p.created_date DESC LIMIT ${limit}`,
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
    const rows = await db.query(`${PRODUCT_SELECT} WHERE p.id = ?`, [req.params.id]);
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
    const created = await db.insert('products', {
      title,
      description: description || null,
      price: price || 0,
      images: JSON.stringify(images || []),
      seller_email: req.user.email,
      category: category || null,
      cond: condition || null,
    });
    const { cond, ...rest } = created;
    res.status(201).json({ ...rest, condition: cond });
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
