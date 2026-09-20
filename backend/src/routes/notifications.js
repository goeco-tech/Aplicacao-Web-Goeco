const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// A coluna é is_read porque `read` é palavra reservada no MySQL;
// a API devolve `read` para manter o contrato com o frontend.
const NOTIF_SELECT = `SELECT id, user_email, type, message, is_read,
                             from_email, post_id, created_date
                      FROM notifications`;

// MySQL devolve TINYINT como 0/1; o frontend espera booleano.
const toApi = ({ is_read, ...rest }) => ({ ...rest, read: !!is_read });

// GET /api/notifications?read=false
router.get('/', auth, async (req, res) => {
  const conditions = ['user_email = ?'];
  const params = [req.user.email];
  if (req.query.read !== undefined) {
    conditions.push('is_read = ?');
    params.push(req.query.read === 'true' ? 1 : 0);
  }
  try {
    const rows = await db.query(
      `${NOTIF_SELECT} WHERE ${conditions.join(' AND ')}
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
  const { user_email, type, message, from_email, post_id } = req.body;
  if (!user_email || !type)
    return res.status(400).json({ error: 'user_email e type são obrigatórios' });
  try {
    const created = await db.insert('notifications', {
      user_email,
      type,
      message: message || null,
      from_email: from_email || null,
      post_id: post_id || null,
    });
    res.status(201).json(toApi(created));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/read-all — antes de /:id para não ser capturada por ela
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
    const rows = await db.query(`${NOTIF_SELECT} WHERE id = ?`, [req.params.id]);
    res.json(rows[0] ? toApi(rows[0]) : {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
