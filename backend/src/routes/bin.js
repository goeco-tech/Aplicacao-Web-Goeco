const router = require('express').Router();
const { createHash, randomBytes } = require('crypto');
const { falhaInterna } = require('../erro');
const db = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { CATALOGO, MAX_POR_REGISTRO, JANELA_LIXEIRA_MIN, aplicarConfirmacao } = require('../descartes');
const { identificarImagem } = require('../visao');
const { registrarItem } = require('../sessaoItem');
const qrtoken = require('../qrtoken');

const hash = (chave) => createHash('sha256').update(chave).digest('hex');

// ── Quem está falando: a lixeira (chave) ou uma conta usando o simulador ─────
// Dispositivo real: cabeçalho X-Bin-Key; o ecoponto vem da chave.
// Simulador: login normal; o ecoponto vem do corpo ou da query.
// → undefined (sem chave) | false (chave inválida) | { ecopontoId, quem }
async function lixeiraPelaChave(req) {
  const chave = req.get('x-bin-key');
  if (!chave) return undefined;
  const rows = await db.query('SELECT ecoponto_id FROM chaves_lixeira WHERE chave_hash = ?', [hash(chave)]);
  return rows.length ? { ecopontoId: rows[0].ecoponto_id, quem: `lixeira:${rows[0].ecoponto_id}` } : false;
}
const ecopontoDoSimulador = (req) => req.body?.eco_point_id || req.query?.eco_point_id || null;

// Só a lixeira (chave) ou um admin. Usado onde se cadastra ou identifica item sem a conta
// do dono, que um usuário comum não pode fazer.
async function lixeiraOuAdmin(req, res, next) {
  try {
    const k = await lixeiraPelaChave(req);
    if (k === false) return res.status(401).json({ error: 'Chave da lixeira inválida' });
    if (k) { req.lixeira = k; return next(); }
    auth(req, res, () =>
      admin(req, res, () => {
        req.lixeira = { ecopontoId: ecopontoDoSimulador(req), quem: `simulador:${req.user.email}` };
        next();
      })
    );
  } catch (err) {
    falhaInterna(req, res, err);
  }
}

// A lixeira (chave) ou QUALQUER conta logada usando a tela da lixeira simulada.
//
// FASE DE TESTE: o simulador está aberto, e qualquer conta vê (nome e pontos) e encerra a
// sessão de qualquer outra, o que o teste com duas contas precisa. ANTES DE USAR COM
// USUÁRIOS DE VERDADE, defina LIXEIRA_SIMULADOR_RESTRITO=1 na Vercel: aí quem não é admin
// só enxerga e encerra a PRÓPRIA sessão (`soDaConta`).
async function lixeiraOuUsuario(req, res, next) {
  try {
    const k = await lixeiraPelaChave(req);
    if (k === false) return res.status(401).json({ error: 'Chave da lixeira inválida' });
    if (k) { req.lixeira = { ...k, soDaConta: null }; return next(); }
    auth(req, res, async () => {
      try {
        const [u] = await db.query('SELECT papel FROM usuarios WHERE id = ?', [req.user.id]);
        req.lixeira = {
          ecopontoId: ecopontoDoSimulador(req),
          quem: `simulador:${req.user.email}`,
          soDaConta: process.env.LIXEIRA_SIMULADOR_RESTRITO === '1' && u?.papel !== 'admin' ? req.user.email : null,
        };
        next();
      } catch (err) {
        falhaInterna(req, res, err);
      }
    });
  } catch (err) {
    falhaInterna(req, res, err);
  }
}

// POST /api/bin/identify   { image: "data:image/jpeg;base64,...", eco_point_id? }
// A câmera da lixeira (com câmera própria) manda uma foto; o Gemini identifica o
// objeto e o servidor junta pontos, CO₂ e peso do catálogo. NÃO registra nada.
// (O celular do usuário conectado usa POST /api/discards/bin-session/identify.)
router.post('/identify', lixeiraOuAdmin, async (req, res) => {
  try {
    const r = await identificarImagem(req.body.image, req.lixeira.quem);
    if (!r.ok) return res.status(r.status).json({ error: r.error });
    res.json(r.dados);
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// ── Pareamento: a lixeira mostra um QR, o celular do usuário escaneia e conecta a conta ──


// Dispositivo real só mexe em sessões do próprio ecoponto; o simulador (admin) em qualquer uma.
const eDispositivo = (req) => req.lixeira.quem.startsWith('lixeira:');

// POST /api/bin/pairing   (ecoponto: pela chave, ou eco_point_id no simulador)
// Gera o token do QR que a lixeira exibe. Vale 60 s e só conecta uma conta; a lixeira
// pede outro antes de vencer e depois que alguém conecta. Mostre o QR como o link
// `${site}/conectar#${token}` (o celular abre o site com a câmera comum).
router.post('/pairing', lixeiraOuUsuario, async (req, res) => {
  if (!req.lixeira.ecopontoId) return res.status(400).json({ error: 'eco_point_id é obrigatório' });
  try {
    const eco = await db.query('SELECT id FROM ecopontos WHERE id = ?', [req.lixeira.ecopontoId]);
    if (!eco.length) return res.status(400).json({ error: 'Ecoponto não encontrado' });
    res.json(qrtoken.gerar(req.lixeira.ecopontoId));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// GET /api/bin/session/current   (?eco_point_id= no simulador)
// A lixeira pergunta se alguém conectou. Quando `session` deixa de ser null, a
// conta está ligada a este dispositivo: abra a câmera e reconheça os itens.
router.get('/session/current', lixeiraOuUsuario, async (req, res) => {
  if (!req.lixeira.ecopontoId) return res.status(400).json({ error: 'eco_point_id é obrigatório' });
  try {
    const [s] = await db.query(
      `SELECT s.id, s.data_expiracao, u.nome_exibicao, u.nome_completo, u.pontos
         FROM sessoes_lixeira s JOIN usuarios u ON u.email = s.email_usuario
        WHERE s.ecoponto_id = ? AND s.status = 'ativa' AND s.data_expiracao > NOW()
          AND (?::text IS NULL OR s.email_usuario = ?::text)
        ORDER BY s.data_criacao DESC LIMIT 1`,
      [req.lixeira.ecopontoId, req.lixeira.soDaConta, req.lixeira.soDaConta]
    );
    if (!s) return res.json({ session: null });
    const [resumo] = await db.query(
      'SELECT COUNT(*)::int AS itens, COALESCE(SUM(pontos),0)::int AS pontos FROM descartes WHERE sessao_id = ?',
      [s.id]
    );
    res.json({
      session: {
        id: s.id,
        expires_at: s.data_expiracao,
        user: { name: s.nome_exibicao || s.nome_completo, total_points: s.pontos },
        items: resumo.itens,
        points: resumo.pontos,
      },
    });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/bin/session/item   { session_id, item_code, quantity? }
// A lixeira (com câmera própria) reconheceu um item: o descarte nasce JÁ CONFIRMADO na
// conta da sessão, soma os pontos e renova o prazo da sessão.
router.post('/session/item', lixeiraOuAdmin, async (req, res) => {
  const entrada = CATALOGO.find((c) => c.code === req.body.item_code);
  if (!entrada) return res.status(400).json({ error: 'item_code desconhecido', valid: CATALOGO.map((c) => c.code) });
  const qtd = Number(req.body.quantity ?? 1);
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > MAX_POR_REGISTRO)
    return res.status(400).json({ error: `quantity deve ser de 1 a ${MAX_POR_REGISTRO}` });
  if (typeof req.body.session_id !== 'string' || !req.body.session_id)
    return res.status(400).json({ error: 'session_id é obrigatório' });

  try {
    const r = await registrarItem({
      sessaoId: req.body.session_id,
      entrada,
      qtd,
      quem: req.lixeira.quem,
      ecopontoDoDispositivo: eDispositivo(req) ? req.lixeira.ecopontoId : null,
    });
    if (!r.ok) return res.status(r.status).json({ error: r.error });
    res.status(201).json(r.body);
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/bin/session/end   { session_id }
// A lixeira encerra a sessão (fim do atendimento). Devolve o resumo do que foi descartado.
router.post('/session/end', lixeiraOuUsuario, async (req, res) => {
  if (typeof req.body.session_id !== 'string' || !req.body.session_id)
    return res.status(400).json({ error: 'session_id é obrigatório' });
  try {
    const eco = eDispositivo(req) ? req.lixeira.ecopontoId : null;
    const rows = await db.query(
      `UPDATE sessoes_lixeira SET status = 'encerrada', data_encerramento = NOW()
        WHERE id = ? AND status = 'ativa'
          AND (?::text IS NULL OR ecoponto_id = ?::text)
          AND (?::text IS NULL OR email_usuario = ?::text)
        RETURNING id`,
      [req.body.session_id, eco, eco, req.lixeira.soDaConta, req.lixeira.soDaConta]
    );
    if (!rows.length) return res.status(404).json({ error: 'Sessão ativa não encontrada' });
    const resumo = await db.query(
      'SELECT COUNT(*)::int AS itens, COALESCE(SUM(pontos),0)::int AS pontos FROM descartes WHERE sessao_id = ?',
      [req.body.session_id]
    );
    res.json({ ok: true, items: resumo[0].itens, points: resumo[0].pontos });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// ── API da lixeira (autenticada pela chave do dispositivo, não por usuário) ──

// POST /api/bin/recognize   Header: X-Bin-Key   Body: { item_code, quantity? }
// A lixeira avisa que reconheceu um item. O servidor procura o descarte
// pendente MAIS ANTIGO daquele ecoponto, do mesmo tipo, registrado nos últimos
// JANELA_LIXEIRA_MIN minutos, e soma a quantidade reconhecida. Quando chega à
// quantidade declarada, confirma e libera os pontos do dono.
router.post('/recognize', async (req, res) => {
  const chave = req.get('x-bin-key');
  if (!chave) return res.status(401).json({ error: 'Chave da lixeira não informada' });

  const entrada = CATALOGO.find((c) => c.code === req.body.item_code);
  if (!entrada) return res.status(400).json({ error: 'item_code desconhecido', valid: CATALOGO.map((c) => c.code) });
  const qtd = Number(req.body.quantity ?? 1);
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > MAX_POR_REGISTRO)
    return res.status(400).json({ error: `quantity deve ser de 1 a ${MAX_POR_REGISTRO}` });

  let client;
  try {
    const lixeiras = await db.query('SELECT ecoponto_id FROM chaves_lixeira WHERE chave_hash = ?', [hash(chave)]);
    if (!lixeiras.length) return res.status(401).json({ error: 'Chave da lixeira inválida' });
    const ecopontoId = lixeiras[0].ecoponto_id;

    client = await db.pool.connect();
    await client.query('BEGIN');

    // SKIP LOCKED: duas leituras simultâneas não disputam o mesmo descarte.
    const { rows } = await client.query(
      `SELECT id, email_usuario, item, quantidade, qtd_reconhecida, pontos, peso_kg, co2_evitado_kg
         FROM descartes
        WHERE ecoponto_id = $1 AND codigo_item = $2 AND status = 'pendente'
          AND qtd_reconhecida < quantidade
          AND data_criacao > NOW() - INTERVAL '${JANELA_LIXEIRA_MIN} minutes'
        ORDER BY data_criacao ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED`,
      [ecopontoId, entrada.code]
    );

    // Na Vercel o pool tem 1 conexão (db.js): sempre soltar o client antes de
    // responder ou de usar o pool de novo, senão a requisição trava (504).
    if (!rows.length) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return res.status(404).json({ error: 'Nenhum descarte pendente para este item nesta lixeira' });
    }

    const d = rows[0];
    const reconhecidas = Math.min(d.quantidade, d.qtd_reconhecida + qtd);
    const completo = reconhecidas >= d.quantidade;

    if (completo) {
      await client.query(
        `UPDATE descartes
            SET qtd_reconhecida = $1, status = 'confirmado', data_confirmacao = NOW(), confirmado_por = $2
          WHERE id = $3`,
        [reconhecidas, `lixeira:${ecopontoId}`, d.id]
      );
      await aplicarConfirmacao(client, d, db.randomUUID);
    } else {
      await client.query('UPDATE descartes SET qtd_reconhecida = $1 WHERE id = $2', [reconhecidas, d.id]);
    }

    await client.query('COMMIT');
    client.release();
    client = null;

    res.json({ ok: true, discard_id: d.id, recognized: reconhecidas, expected: d.quantidade, confirmed: completo });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    falhaInterna(req, res, err);
  } finally {
    if (client) client.release();
  }
});

// ── Gestão (admin) ───────────────────────────────────────────────────────────

// GET /api/bin/ecopoints — ecopontos e se já têm chave de lixeira
router.get('/ecopoints', auth, admin, async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT e.id, e.nome AS name, e.endereco AS address, e.ativo AS active,
              (c.ecoponto_id IS NOT NULL) AS has_key, c.data_criacao AS key_created
         FROM ecopontos e LEFT JOIN chaves_lixeira c ON c.ecoponto_id = e.id
        ORDER BY e.nome ASC`
    );
    res.json(rows);
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/bin/ecopoints/:id/key — gera (ou troca) a chave da lixeira.
// A chave aparece UMA vez, na resposta; no banco fica só o hash.
router.post('/ecopoints/:id/key', auth, admin, async (req, res) => {
  try {
    const eco = await db.query('SELECT id FROM ecopontos WHERE id = ?', [req.params.id]);
    if (!eco.length) return res.status(404).json({ error: 'Ecoponto não encontrado' });

    const chave = `lx_${randomBytes(24).toString('hex')}`;
    await db.query(
      `INSERT INTO chaves_lixeira (ecoponto_id, chave_hash) VALUES (?, ?)
       ON CONFLICT (ecoponto_id) DO UPDATE SET chave_hash = EXCLUDED.chave_hash, data_criacao = NOW()`,
      [req.params.id, hash(chave)]
    );
    res.status(201).json({ key: chave });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

module.exports = router;
