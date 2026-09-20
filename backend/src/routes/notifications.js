const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// A coluna é is_read porque READ é palavra reservada no MySQL.
// O frontend lê `read`, então convertemos na resposta — TINYINT vira booleano.
const toApi = ({ is_read, ...resto }) => ({ ...resto, read: !!is_read });

// GET /api/notifications?read=false
router.get('/', auth, async (req, res) => {
  const condicoes = ['user_email = ?'];
  const params = [req.user.email];
  if (req.query.read !== undefined) {
    condicoes.push('is_read = ?');
    params.push(req.query.read === 'true' ? 1 : 0);
  }
  try {
    const rows = await db.query(
      `SELECT * FROM notifications WHERE ${condicoes.join(' AND ')}
       ORDER BY created_date DESC LIMIT 50`,
      params
    );
    res.json(rows.map(toApi));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notifications
router.post('/', auth, async (req, res) => {
  const { user_email, type, title, message, from_user, post_id } = req.body;
  if (!user_email || !type)
    return res.status(400).json({ error: 'user_email e type são obrigatórios' });
  try {
    const criada = await db.insert('notifications', {
      user_email,
      type,
      title: title || null,
      message: message || null,
      from_user: from_user || null,
      post_id: post_id || null,
    });
    res.status(201).json(toApi(criada));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Antes de /:id para não ser capturada por ela
router.put('/read-all', auth, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = 1 WHERE user_email = ?', [req.user.email]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id
router.put('/:id', auth, async (req, res) => {
  try {
    await db.query(
      'UPDATE notifications SET is_read = ? WHERE id = ? AND user_email = ?',
      [req.body.read ? 1 : 0, req.params.id, req.user.email]
    );
    const rows = await db.query('SELECT * FROM notifications WHERE id = ?', [req.params.id]);
    res.json(rows[0] ? toApi(rows[0]) : {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
