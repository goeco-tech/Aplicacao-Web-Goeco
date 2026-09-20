const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

const POST_SELECT = `SELECT p.*, u.full_name AS author_name, u.avatar_url AS author_avatar
                     FROM posts p LEFT JOIN users u ON p.author_email = u.email`;

// GET /api/posts?limit=50&author_email=x
router.get('/', async (req, res) => {
  const { author_email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  try {
    const where = author_email ? 'WHERE p.author_email = ?' : '';
    const params = author_email ? [author_email] : [];
    const rows = await db.query(
      `${POST_SELECT} ${where} ORDER BY p.created_date DESC LIMIT ${limit}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/posts
router.post('/', auth, async (req, res) => {
  const { content, image_url } = req.body;
  if (!content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const post = await db.insert('posts', {
      author_email: req.user.email,
      content,
      image_url: image_url || null,
      likes: JSON.stringify([]),
    });
    res.status(201).json(post);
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
      `SELECT c.*, u.full_name AS author_name, u.avatar_url AS author_avatar
       FROM comments c LEFT JOIN users u ON c.author_email = u.email
       WHERE c.post_id = ? ORDER BY c.created_date DESC LIMIT 20`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', auth, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'content é obrigatório' });
  try {
    const comment = await db.insert('comments', {
      post_id: req.params.id,
      author_email: req.user.email,
      content,
    });
    await db.query(
      'UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?',
      [req.params.id]
    );
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
