const db = require('../db');

// Usar depois de auth. O papel é lido do banco a cada chamada (não do token),
// então remover o admin de alguém vale na hora.
module.exports = async (req, res, next) => {
  try {
    const rows = await db.query('SELECT papel FROM usuarios WHERE id = ?', [req.user.id]);
    if (rows[0]?.papel !== 'admin')
      return res.status(403).json({ error: 'Acesso restrito a administradores' });
    next();
  } catch {
    res.status(500).json({ error: 'Erro ao verificar permissão' });
  }
};
