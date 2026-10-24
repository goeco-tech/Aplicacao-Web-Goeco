const router = require('express').Router();
const { falhaInterna } = require('../erro');
const db = require('../db');
const { coluna } = require('../mapeamento');

// Rota pública (sem login): nem a senha nem quem é admin saem daqui. O papel
// do próprio usuário vem por /api/auth/me, que é o que o frontend usa.
const publico = ({ password_hash, role, ...resto }) => resto;
const ORDENAVEIS = ['points', 'full_name', 'created_date', 'total_discards'];

// GET /api/users?sort=-points&limit=20&email=x
router.get('/', async (req, res) => {
  const { sort = '-points', email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 500);
  try {
    const desc = sort.startsWith('-');
    const campo = sort.replace(/^-/, '');
    const ordem = coluna('usuarios', ORDENAVEIS.includes(campo) ? campo : 'points');

    const where = email ? 'WHERE email = ?' : '';
    const params = email ? [email] : [];

    const rows = await db.buscar(
      'usuarios',
      `${where} ORDER BY "${ordem}" ${desc ? 'DESC' : 'ASC'} LIMIT ${limit}`,
      params
    );
    res.json(rows.map(publico));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// GET /api/users/:id  (aceita id ou email)
router.get('/:id', async (req, res) => {
  try {
    const rows = await db.buscar('usuarios', 'WHERE id = ? OR email = ?', [
      req.params.id, req.params.id,
    ]);
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(publico(rows[0]));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

module.exports = router;
