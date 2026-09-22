const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/follows?follower_email=x&following_email=y
router.get('/', async (req, res) => {
  const { follower_email, following_email } = req.query;
  const condicoes = [];
  const params = [];
  if (follower_email) { condicoes.push('email_seguidor = ?'); params.push(follower_email); }
  if (following_email) { condicoes.push('email_seguido = ?'); params.push(following_email); }
  try {
    const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
    res.json(await db.buscar('seguidores', `${where} ORDER BY data_criacao DESC`, params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/follows
router.post('/', auth, async (req, res) => {
  const { follower_email, following_email } = req.body;
  if (!follower_email || !following_email)
    return res.status(400).json({ error: 'follower_email e following_email são obrigatórios' });
  try {
    const existente = await db.buscar('seguidores',
      'WHERE email_seguidor = ? AND email_seguido = ?', [follower_email, following_email]);
    if (existente.length) return res.json(existente[0]);

    res.status(201).json(await db.insert('seguidores', { follower_email, following_email }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/follows/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM seguidores WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
