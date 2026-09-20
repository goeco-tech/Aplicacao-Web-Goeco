const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/comments?post_id=X&sort=-created_date&limit=20
router.get('/', async (req, res) => {
  const { post_id, sort = '-created_date' } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  try {
    const where = post_id ? 'WHERE c.post_id = ?' : '';
    const params = post_id ? [post_id] : [];
    const desc = sort.startsWith('-');
    const field = sort.replace(/^-/, '');
    const rows = await db.query(
      `SELECT c.*, u.full_name AS author_name, u.avatar_url AS author_avatar
       FROM comments c LEFT JOIN users u ON c.author_email = u.email
       ${where} ORDER BY c.${field} ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/comments
router.post('/', auth, async (req, res) => {
  const { post_id, content } = req.body;
  if (!post_id || !content)
    return res.status(400).json({ error: 'post_id e content são obrigatórios' });
  try {
    const comment = await db.insert('comments', {
      post_id,
      author_email: req.user.email,
      content,
    });
    await db.query('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?', [post_id]);
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/comments/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const rows = await db.query('SELECT post_id FROM comments WHERE id = ? AND author_email = ?', [
      req.params.id, req.user.email,
    ]);
    if (!rows.length) return res.status(404).json({ error: 'Comentário não encontrado' });
    await db.query('DELETE FROM comments WHERE id = ?', [req.params.id]);
    await db.query('UPDATE posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = ?', [rows[0].post_id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
