const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

const CAMPOS = [
  'content', 'image_url', 'author_name', 'author_avatar', 'author_level',
  'waste_kg', 'waste_type', 'eco_point_name', 'location', 'achievement',
];

// GET /api/posts?limit=50&author_email=x
router.get('/', async (req, res) => {
  const { author_email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  try {
    const where = author_email ? 'WHERE author_email = ?' : '';
    const params = author_email ? [author_email] : [];
    const rows = await db.query(
      `SELECT * FROM posts ${where} ORDER BY created_date DESC LIMIT ${limit}`,
      params
    );
    res.json(rows);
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
    res.status(201).json(await db.insert('posts', dados));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/posts/:id — curtidas e contadores
router.put('/:id', auth, async (req, res) => {
  const { likes, likes_count, comments_count } = req.body;
  const sets = [];
  const params = [];
  if (likes !== undefined) { sets.push('likes = ?'); params.push(JSON.stringify(likes)); }
  if (likes_count !== undefined) { sets.push('likes_count = ?'); params.push(likes_count); }
  if (comments_count !== undefined) { sets.push('comments_count = ?'); params.push(comments_count); }
  if (!sets.length) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

  try {
    params.push(req.params.id);
    await db.query(`UPDATE posts SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Post não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM posts WHERE id = ? AND author_email = ?', [
      req.params.id, req.user.email,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/posts/:id/comments
router.get('/:id/comments', async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT * FROM comments WHERE post_id = ? ORDER BY created_date DESC LIMIT 20`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', auth, async (req, res) => {
  const { content, author_name } = req.body;
  if (!content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const comentario = await db.insert('comments', {
      post_id: req.params.id,
      author_email: req.user.email,
      author_name: author_name || null,
      content,
    });
    await db.query(
      'UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?',
      [req.params.id]
    );
    res.status(201).json(comentario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
