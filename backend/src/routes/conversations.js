const router = require('express').Router();
const { falhaInterna } = require('../erro');
const db = require('../db');
const auth = require('../middleware/auth');
const { participaDaConversa } = require('../acesso');

// GET /api/conversations — as do usuário logado
router.get('/', auth, async (req, res) => {
  try {
    res.json(await db.buscar(
      'conversas',
      'WHERE participantes @> to_jsonb(?::text) ORDER BY data_ultima_mensagem DESC LIMIT 50',
      [req.user.email]
    ));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/conversations
router.post('/', auth, async (req, res) => {
  const { participants, participant_names, last_message, is_group, group_name } = req.body;
  if (!Array.isArray(participants) || !participants.length
      || !participants.every((e) => typeof e === 'string' && e.trim()))
    return res.status(400).json({ error: 'participants deve ser um array não vazio' });
  // Quem cria precisa estar na conversa: senão dava para abrir conversas entre
  // outras pessoas ou falar com alguém sem aparecer como participante.
  if (!participants.includes(req.user.email))
    return res.status(400).json({ error: 'Você precisa participar da conversa' });
  try {
    // Os nomes vêm do cadastro, não do cliente — senão qualquer um apareceria
    // na caixa de entrada de outra pessoa como "Suporte GO-ECO". O nome enviado
    // só vale para e-mail que não tem cadastro.
    const cadastrados = await db.query(
      'SELECT email, nome_completo FROM usuarios WHERE email = ANY(?::text[])',
      [participants]
    );
    const nomeDe = new Map(cadastrados.map((u) => [u.email, u.nome_completo]));
    const nomes = participants.map((e, i) =>
      nomeDe.get(e) ?? (typeof participant_names?.[i] === 'string' ? participant_names[i] : ''));

    res.status(201).json(await db.insert('conversas', {
      participants: JSON.stringify(participants),
      participant_names: JSON.stringify(nomes),
      last_message: last_message || null,
      last_message_date: db.agora(),
      is_group: !!is_group,
      group_name: group_name || null,
    }));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// PUT /api/conversations/:id
router.put('/:id', auth, async (req, res) => {
  try {
    // Só quem participa pode alterar; 404 para não confirmar que a conversa existe.
    if (!(await participaDaConversa(req.params.id, req.user.email)))
      return res.status(404).json({ error: 'Conversa não encontrada' });
    const atualizada = await db.atualizar('conversas', req.params.id, {
      last_message: req.body.last_message ?? null,
      last_message_date: db.agora(),
    });
    res.json(atualizada || {});
  } catch (err) {
    console.error('PUT /conversations', err.message);
    res.status(500).json({ error: 'Não foi possível atualizar a conversa' });
  }
});

module.exports = router;
