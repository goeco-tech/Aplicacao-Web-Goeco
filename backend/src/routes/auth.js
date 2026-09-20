const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const PUBLIC_FIELDS =
  'id, email, full_name, display_name, bio, avatar_url, banner_url, seller_type, points, total_discards, total_weight_kg, co2_saved_kg, created_date';

const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { email, password, full_name } = req.body;
  if (!email || !password || !full_name)
    return res.status(400).json({ error: 'email, password e full_name são obrigatórios' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
  try {
    const exists = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(409).json({ error: 'Este email já está cadastrado' });

    const created = await db.insert('users', {
      email,
      password_hash: await bcrypt.hash(password, 10),
      full_name,
      display_name: full_name,
    });
    const { password_hash, ...user } = created;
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
    const rows = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Email ou senha incorretos' });

    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Email ou senha incorretos' });

    const { password_hash, ...user } = rows[0];
    res.json({ token: sign(user), user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const rows = await db.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me', authMiddleware, async (req, res) => {
  const editable = [
    'display_name', 'bio', 'avatar_url', 'banner_url',
    'points', 'total_discards', 'total_weight_kg', 'co2_saved_kg',
  ];
  const fields = editable.filter((f) => req.body[f] !== undefined);
  if (!fields.length) return res.status(400).json({ error: 'Nenhum campo para atualizar' });

  try {
    await db.query(
      `UPDATE users SET ${fields.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`,
      [...fields.map((f) => req.body[f]), req.user.id]
    );
    const rows = await db.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [req.user.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
