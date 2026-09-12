const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/posts?sort=-created_date&limit=50&author_email=x
router.get('/', async (req, res) => {
  const { limit = 50, author_email } = req.query;
  try {
    let q = `SELECT p.*, u.full_name as author_name, u.avatar_url as author_avatar
             FROM posts p LEFT JOIN users u ON p.author_email = u.email`;
    const params = [];
    if (author_email) {
      params.push(author_email);
      q += ` WHERE p.author_email=$${params.length}`;
    }
    params.push(parseInt(limit) || 50);
    q += ` ORDER BY p.created_date DESC LIMIT $${params.length}`;
    const { rows } = await db.query(q, params);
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
    const { rows } = await db.query(
      `INSERT INTO posts (author_email, content, image_url) VALUES ($1,$2,$3)
       RETURNING *`,
      [req.user.email, content, image_url || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/posts/:id (like toggle, update likes_count, comments_count)
router.put('/:id', auth, async (req, res) => {
  const { likes, likes_count, comments_count } = req.body;
  try {
    const sets = [];
    const params = [];
    if (likes !== undefined) { params.push(likes); sets.push(`likes=$${params.length}`); }
    if (likes_count !== undefined) { params.push(likes_count); sets.push(`likes_count=$${params.length}`); }
    if (comments_count !== undefined) { params.push(comments_count); sets.push(`comments_count=$${params.length}`); }
    if (!sets.length) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    sets.push(`updated_date=NOW()`);
    params.push(req.params.id);
    const { rows } = await db.query(
      `UPDATE posts SET ${sets.join(',')} WHERE id=$${params.length} RETURNING *`,
      params
    );
    if (!rows.length) return res.status(404).json({ error: 'Post não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM posts WHERE id=$1 AND author_email=$2', [req.params.id, req.user.email]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/posts/:id/comments
router.get('/:id/comments', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, u.full_name as author_name, u.avatar_url as author_avatar
       FROM comments c LEFT JOIN users u ON c.author_email = u.email
       WHERE c.post_id=$1 ORDER BY c.created_date DESC LIMIT 20`,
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
    const { rows } = await db.query(
      `INSERT INTO comments (post_id, author_email, content) VALUES ($1,$2,$3) RETURNING *`,
      [req.params.id, req.user.email, content]
    );
    await db.query(
      'UPDATE posts SET comments_count=comments_count+1, updated_date=NOW() WHERE id=$1',
      [req.params.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
