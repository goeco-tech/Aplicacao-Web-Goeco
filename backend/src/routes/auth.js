const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { email, password, full_name } = req.body;
  if (!email || !password || !full_name)
    return res.status(400).json({ error: 'email, password e full_name são obrigatórios' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
  try {
    const exists = await db.query('SELECT id FROM users WHERE email=$1', [email]);
    if (exists.rows.length) return res.status(409).json({ error: 'Este email já está cadastrado' });
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, full_name, display_name)
       VALUES ($1,$2,$3,$3) RETURNING id,email,full_name,display_name,bio,avatar_url,banner_url,points,total_discards,total_weight_kg,co2_saved_kg,created_date`,
      [email, hash, full_name]
    );
    res.status(201).json({ token: sign(rows[0]), user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email e password são obrigatórios' });
  try {
    const { rows } = await db.query(
      'SELECT * FROM users WHERE email=$1', [email]
    );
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
    const { rows } = await db.query(
      'SELECT id,email,full_name,display_name,bio,avatar_url,banner_url,points,total_discards,total_weight_kg,co2_saved_kg,created_date FROM users WHERE id=$1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me', authMiddleware, async (req, res) => {
  const { display_name, bio, avatar_url, banner_url, points, total_discards, total_weight_kg, co2_saved_kg } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE users SET
        display_name = COALESCE($1, display_name),
        bio = COALESCE($2, bio),
        avatar_url = COALESCE($3, avatar_url),
        banner_url = COALESCE($4, banner_url),
        points = COALESCE($5, points),
        total_discards = COALESCE($6, total_discards),
        total_weight_kg = COALESCE($7, total_weight_kg),
        co2_saved_kg = COALESCE($8, co2_saved_kg),
        updated_date = NOW()
       WHERE id=$9
       RETURNING id,email,full_name,display_name,bio,avatar_url,banner_url,points,total_discards,total_weight_kg,co2_saved_kg`,
      [display_name, bio, avatar_url, banner_url, points, total_discards, total_weight_kg, co2_saved_kg, req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
