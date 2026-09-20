const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

// A senha nunca sai daqui: db.buscar traduz as colunas e senha_hash
// só é lida na consulta crua do login.
const publico = ({ password_hash, ...resto }) => resto;

router.post('/register', async (req, res) => {
  const { email, password, full_name } = req.body;
  if (!email || !password || !full_name)
    return res.status(400).json({ error: 'email, password e full_name são obrigatórios' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
  try {
    const existe = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existe.length) return res.status(409).json({ error: 'Este email já está cadastrado' });

    const criado = await db.insert('usuarios', {
      email,
      password_hash: await bcrypt.hash(password, 10),
      full_name,
      display_name: full_name,
    });
    const user = publico(criado);
    res.status(201).json({ token: sign(user), user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'email e password são obrigatórios' });
  try {
    const rows = await db.query('SELECT id, senha_hash FROM usuarios WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Email ou senha incorretos' });

    const ok = await bcrypt.compare(password, rows[0].senha_hash);
    if (!ok) return res.status(401).json({ error: 'Email ou senha incorretos' });

    const achados = await db.buscar('usuarios', 'WHERE id = ?', [rows[0].id]);
    const user = publico(achados[0]);
    res.json({ token: sign(user), user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const rows = await db.buscar('usuarios', 'WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(publico(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me', authMiddleware, async (req, res) => {
  const editaveis = [
    'display_name', 'bio', 'avatar_url', 'banner_url', 'seller_type',
    'points', 'total_discards', 'total_weight_kg', 'co2_saved_kg',
  ];
  const dados = {};
  for (const campo of editaveis) {
    if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
  }
  if (!Object.keys(dados).length)
    return res.status(400).json({ error: 'Nenhum campo para atualizar' });

  try {
    const atualizado = await db.atualizar('usuarios', req.user.id, dados);
    res.json(publico(atualizado));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
