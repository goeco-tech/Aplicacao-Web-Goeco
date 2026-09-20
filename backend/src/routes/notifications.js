const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/notifications?read=false
router.get('/', auth, async (req, res) => {
  const condicoes = ['email_usuario = ?'];
  const params = [req.user.email];
  if (req.query.read !== undefined) {
    condicoes.push('lida = ?');
    params.push(req.query.read === 'true' ? 1 : 0);
  }
  try {
    res.json(await db.buscar(
      'notificacoes',
      `WHERE ${condicoes.join(' AND ')} ORDER BY data_criacao DESC LIMIT 50`,
      params
    ));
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
    res.status(201).json(await db.insert('notificacoes', {
      user_email,
      type,
      title: title || null,
      message: message || null,
      from_user: from_user || null,
      post_id: post_id || null,
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Antes de /:id para não ser capturada por ela
router.put('/read-all', auth, async (req, res) => {
  try {
    await db.query('UPDATE notificacoes SET lida = 1 WHERE email_usuario = ?', [req.user.email]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id
router.put('/:id', auth, async (req, res) => {
  try {
    await db.query('UPDATE notificacoes SET lida = ? WHERE id = ? AND email_usuario = ?', [
      req.body.read ? 1 : 0, req.params.id, req.user.email,
    ]);
    const rows = await db.buscar('notificacoes', 'WHERE id = ?', [req.params.id]);
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
