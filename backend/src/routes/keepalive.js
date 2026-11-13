const router = require('express').Router();
const config = require('../config');
const { falhaInterna } = require('../erro');

// Evita que o Supabase (plano Free) pause o projeto por inatividade.
// A Vercel chama esta rota uma vez por dia (veja "crons" em vercel.json) e ela
// GRAVA um timestamp: uma leitura sozinha pode não contar como atividade.
//
// Se CRON_SECRET estiver definido na Vercel, a rota exige o cabeçalho
// "Authorization: Bearer <CRON_SECRET>", que a própria Vercel envia nas
// chamadas do cron. Sem a variável a rota fica aberta: o efeito é só
// regravar um carimbo de hora, então não há dado a proteger.
router.get('/', async (req, res) => {
  const segredo = process.env.CRON_SECRET;
  if (segredo && req.get('authorization') !== `Bearer ${segredo}`) {
    return res.status(401).json({ error: 'Não autorizado' });
  }
  try {
    const agora = new Date().toISOString();
    await config.gravar('ultimo_ping', agora);
    res.json({ ok: true, ultimo_ping: agora });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

module.exports = router;
