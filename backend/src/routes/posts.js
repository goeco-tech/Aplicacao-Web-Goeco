const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

const CAMPOS = [
  'content', 'image_url', 'author_name', 'author_avatar', 'author_level',
  'waste_kg', 'waste_type', 'eco_point_name', 'achievement',
];

// GET /api/posts?limit=50&author_email=x
router.get('/', async (req, res) => {
  const { author_email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  try {
    const where = author_email ? 'WHERE email_autor = ?' : '';
    const params = author_email ? [author_email] : [];
    res.json(await db.buscar('publicacoes', `${where} ORDER BY data_criacao DESC LIMIT ${limit}`, params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/posts
router.post('/', auth, async (req, res) => {
  if (!req.body.content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const dados = { author_email: req.user.email, likes: JSON.stringify([]) };
    for (const campo of CAMPOS) {
      if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
    }
    res.status(201).json(await db.insert('publicacoes', dados));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/posts/:id — curtidas e contadores
router.put('/:id', auth, async (req, res) => {
  const { likes, likes_count, comments_count } = req.body;
  const dados = {};
  if (likes !== undefined) dados.likes = JSON.stringify(likes);
  if (likes_count !== undefined) dados.likes_count = likes_count;
  if (comments_count !== undefined) dados.comments_count = comments_count;
  if (!Object.keys(dados).length)
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });

  try {
    const atualizado = await db.atualizar('publicacoes', req.params.id, dados);
    if (!atualizado) return res.status(404).json({ error: 'Publicação não encontrada' });
    res.json(atualizado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM publicacoes WHERE id = ? AND email_autor = ?', [
      req.params.id, req.user.email,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
