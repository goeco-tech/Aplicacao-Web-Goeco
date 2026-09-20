const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/comments?post_id=X&sort=-created_date&limit=20
router.get('/', async (req, res) => {
  const { post_id, sort = '-created_date' } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  try {
    const where = post_id ? 'WHERE publicacao_id = ?' : '';
    const params = post_id ? [post_id] : [];
    const desc = sort.startsWith('-');
    res.json(await db.buscar(
      'comentarios',
      `${where} ORDER BY data_criacao ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    ));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/comments
router.post('/', auth, async (req, res) => {
  const { post_id, content, author_name } = req.body;
  if (!post_id || !content)
    return res.status(400).json({ error: 'post_id e content são obrigatórios' });
  try {
    const comentario = await db.insert('comentarios', {
      post_id,
      author_email: req.user.email,
      author_name: author_name || null,
      content,
    });
    await db.query(
      'UPDATE publicacoes SET total_comentarios = total_comentarios + 1 WHERE id = ?',
      [post_id]
    );
    res.status(201).json(comentario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/comments/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const rows = await db.query(
      'SELECT publicacao_id FROM comentarios WHERE id = ? AND email_autor = ?',
      [req.params.id, req.user.email]
    );
    if (!rows.length) return res.status(404).json({ error: 'Comentário não encontrado' });
    await db.query('DELETE FROM comentarios WHERE id = ?', [req.params.id]);
    await db.query(
      'UPDATE publicacoes SET total_comentarios = GREATEST(total_comentarios - 1, 0) WHERE id = ?',
      [rows[0].publicacao_id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
