const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/conversations — as do usuário logado
router.get('/', auth, async (req, res) => {
  try {
    res.json(await db.buscar(
      'conversas',
      'WHERE JSON_CONTAINS(participantes, JSON_QUOTE(?)) ORDER BY data_ultima_mensagem DESC LIMIT 50',
      [req.user.email]
    ));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations
router.post('/', auth, async (req, res) => {
  const { participants, participant_names, last_message, is_group, group_name } = req.body;
  if (!Array.isArray(participants) || !participants.length)
    return res.status(400).json({ error: 'participants deve ser um array não vazio' });
  try {
    res.status(201).json(await db.insert('conversas', {
      participants: JSON.stringify(participants),
      participant_names: JSON.stringify(participant_names || []),
      last_message: last_message || null,
      last_message_date: db.agora(),
      is_group: is_group ? 1 : 0,
      group_name: group_name || null,
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/conversations/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const atualizada = await db.atualizar('conversas', req.params.id, {
      last_message: req.body.last_message ?? null,
      last_message_date: db.agora(),
    });
    res.json(atualizada || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
