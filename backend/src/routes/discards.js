const router = require('express').Router();
const { randomBytes } = require('crypto');
const { falhaInterna } = require('../erro');
const db = require('../db');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// Pontos, CO₂ e peso por unidade. Fica no servidor: o navegador só escolhe o
// item e a quantidade, nunca os pontos (o mesmo quadro aparece no Assistente).
const CATALOGO = [
  { code: 'pilha',       item: 'Pilha / Bateria pequena', category: 'Bateria',        points: 10,  co2: 0.05, weight_kg: 0.05 },
  { code: 'carregador',  item: 'Carregador / Cabo',       category: 'Acessório',      points: 15,  co2: 0.1,  weight_kg: 0.15 },
  { code: 'celular',     item: 'Celular / Smartphone',    category: 'Smartphone',     points: 50,  co2: 0.5,  weight_kg: 0.2 },
  { code: 'tablet',      item: 'Tablet',                  category: 'Tablet',         points: 60,  co2: 0.6,  weight_kg: 0.5 },
  { code: 'notebook',    item: 'Notebook / Laptop',       category: 'Computador',     points: 100, co2: 1.2,  weight_kg: 2.5 },
  { code: 'desktop',     item: 'Computador Desktop',      category: 'Computador',     points: 120, co2: 1.5,  weight_kg: 8 },
  { code: 'monitor',     item: 'Monitor / TV até 32"',    category: 'Display',        points: 80,  co2: 0.9,  weight_kg: 5 },
  { code: 'tv',          item: 'TV / Monitor grande',     category: 'Display',        points: 130, co2: 1.8,  weight_kg: 12 },
  { code: 'impressora',  item: 'Impressora / Scanner',    category: 'Periférico',     points: 70,  co2: 0.8,  weight_kg: 6 },
  { code: 'console',     item: 'Console de videogame',    category: 'Entretenimento', points: 90,  co2: 1.0,  weight_kg: 3 },
];

const MAX_POR_REGISTRO = 20;
const MAX_PENDENTES = 5;   // por usuário, para não encher o banco de códigos
const VALIDADE_DIAS = 7;   // depois disso o código expira e não pontua
const PREFIXO = 'GOECO-';
const arredondar = (n) => Math.round(n * 100) / 100;

// Sem 0/O/1/I/L: o código também pode ser digitado à mão no ecoponto.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function gerarCodigo() {
  const bytes = randomBytes(10);
  let c = '';
  for (const b of bytes) c += ALFABETO[b % ALFABETO.length];
  return PREFIXO + c;
}

// Aceita o texto do QR ou o código digitado: ignora espaços, hífens e caixa.
function normalizarCodigo(bruto) {
  if (typeof bruto !== 'string') return null;
  const limpo = bruto.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const corpo = limpo.startsWith('GOECO') ? limpo.slice(5) : limpo;
  return /^[A-Z0-9]{10}$/.test(corpo) ? PREFIXO + corpo : null;
}

const venceEm = (d) => new Date(new Date(d.created_date).getTime() + VALIDADE_DIAS * 86400000);
// Pendente com prazo vencido aparece como 'expirado' (nada é gravado por isso).
const comStatus = (d) =>
  d.status === 'pendente' && venceEm(d) < new Date() ? { ...d, status: 'expirado' } : d;
const comPrazo = (d) => ({ ...comStatus(d), expires_at: venceEm(d).toISOString() });

// GET /api/discards/catalog
router.get('/catalog', auth, (req, res) => res.json(CATALOGO));

// GET /api/discards  — histórico do usuário logado
router.get('/', auth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  try {
    const rows = await db.buscar(
      'descartes',
      `WHERE email_usuario = ? ORDER BY data_criacao DESC LIMIT ${limit}`,
      [req.user.email]
    );
    res.json(rows.map(comPrazo));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/discards  { item_code, quantity, eco_point_id? }
// Cria o descarte PENDENTE com um código para o QR. Pontos e totais do perfil
// só mudam quando um admin confirma (POST /confirm).
router.post('/', auth, async (req, res) => {
  const { item_code, eco_point_id } = req.body;
  const quantidade = Number(req.body.quantity ?? 1);

  const entrada = CATALOGO.find((c) => c.code === item_code);
  if (!entrada) return res.status(400).json({ error: 'Escolha o tipo de item descartado' });
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_POR_REGISTRO)
    return res.status(400).json({ error: `Quantidade deve ser de 1 a ${MAX_POR_REGISTRO}` });

  try {
    const abertos = await db.query(
      `SELECT COUNT(*)::int AS n FROM descartes
        WHERE email_usuario = ? AND status = 'pendente'
          AND data_criacao > NOW() - INTERVAL '${VALIDADE_DIAS} days'`,
      [req.user.email]
    );
    if (abertos[0].n >= MAX_PENDENTES)
      return res.status(429).json({
        error: `Você já tem ${MAX_PENDENTES} descartes aguardando confirmação. Confirme-os no ecoponto ou cancele algum.`,
      });

    let ecoponto = null;
    if (eco_point_id) {
      const achados = await db.buscar('ecopontos', 'WHERE id = ?', [eco_point_id]);
      if (!achados.length) return res.status(400).json({ error: 'Ecoponto não encontrado' });
      ecoponto = achados[0];
    }

    const criado = await db.insert('descartes', {
      user_email: req.user.email,
      item_code: entrada.code,
      item: entrada.item,
      category: entrada.category,
      quantity: quantidade,
      weight_kg: arredondar(entrada.weight_kg * quantidade),
      points: entrada.points * quantidade,
      co2_saved_kg: arredondar(entrada.co2 * quantidade),
      eco_point_id: ecoponto?.id || null,
      eco_point_name: ecoponto?.name || null,
      status: 'pendente',
      code: gerarCodigo(),
    });
    res.status(201).json({ discard: comPrazo(criado) });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// DELETE /api/discards/:id — o dono cancela um descarte que ainda está pendente
router.delete('/:id', auth, async (req, res) => {
  try {
    const rows = await db.query(
      `DELETE FROM descartes WHERE id = ? AND email_usuario = ? AND status = 'pendente' RETURNING id`,
      [req.params.id, req.user.email]
    );
    if (!rows.length)
      return res.status(404).json({ error: 'Descarte pendente não encontrado' });
    res.json({ ok: true });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// Mensagem para um código que não pode ser confirmado.
function motivoRecusa(d) {
  if (!d) return { status: 404, error: 'Código não encontrado' };
  if (d.status === 'confirmado') return { status: 409, error: 'Este descarte já foi confirmado' };
  if (comStatus(d).status === 'expirado')
    return { status: 410, error: `Código expirado (vale ${VALIDADE_DIAS} dias). Peça para registrar de novo.` };
  return null;
}

// GET /api/discards/lookup/:codigo  (admin) — mostra quem é e o que foi descartado
// antes de confirmar, para o operador conferir com a pessoa e o item na mão.
router.get('/lookup/:codigo', auth, admin, async (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo);
  if (!codigo) return res.status(400).json({ error: 'Código inválido' });
  try {
    const [d] = await db.buscar('descartes', 'WHERE codigo = ?', [codigo]);
    const [dono] = d ? await db.buscar('usuarios', 'WHERE email = ?', [d.user_email]) : [];
    const recusa = motivoRecusa(d);
    if (recusa && !d) return res.status(recusa.status).json({ error: recusa.error });
    res.json({
      discard: comPrazo(d),
      user: dono ? { full_name: dono.full_name, display_name: dono.display_name, email: dono.email } : null,
      can_confirm: !recusa && d.user_email !== req.user.email,
      reason: recusa?.error || (d.user_email === req.user.email ? 'Você não pode confirmar o próprio descarte' : null),
    });
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/discards/confirm  { code }  (admin)
// Marca como confirmado e soma pontos, peso, CO₂ e nº de descartes no perfil do
// dono, na mesma transação. O UPDATE condicional impede confirmar duas vezes.
router.post('/confirm', auth, admin, async (req, res) => {
  const codigo = normalizarCodigo(req.body.code);
  if (!codigo) return res.status(400).json({ error: 'Código inválido' });

  let client;
  try {
    await db.query('SELECT 1'); // garante as migrações antes de abrir a transação
    client = await db.pool.connect();
    await client.query('BEGIN');

    const { rows } = await client.query(
      `UPDATE descartes
          SET status = 'confirmado', data_confirmacao = NOW(), confirmado_por = $2
        WHERE codigo = $1 AND status = 'pendente' AND email_usuario <> $2
          AND data_criacao > NOW() - INTERVAL '${VALIDADE_DIAS} days'
        RETURNING id, email_usuario, item, quantidade, pontos, peso_kg, co2_evitado_kg`,
      [codigo, req.user.email]
    );

    if (!rows.length) {
      await client.query('ROLLBACK');
      // Na Vercel o pool tem 1 conexão (db.js): solta a da transação ANTES de
      // consultar de novo, senão a próxima consulta espera para sempre (504).
      client.release();
      client = null;
      const [d] = await db.buscar('descartes', 'WHERE codigo = ?', [codigo]);
      if (d && d.user_email === req.user.email)
        return res.status(403).json({ error: 'Você não pode confirmar o próprio descarte' });
      const recusa = motivoRecusa(d) || { status: 409, error: 'Não foi possível confirmar este descarte' };
      return res.status(recusa.status).json({ error: recusa.error });
    }

    const d = rows[0];
    await client.query(
      `UPDATE usuarios
          SET pontos = pontos + $1,
              total_descartes = total_descartes + $2,
              peso_total_kg = peso_total_kg + $3,
              co2_evitado_kg = co2_evitado_kg + $4,
              data_atualizacao = NOW()
        WHERE email = $5`,
      [d.pontos, d.quantidade, d.peso_kg, d.co2_evitado_kg, d.email_usuario]
    );

    await client.query(
      `INSERT INTO notificacoes (id, email_usuario, tipo, titulo, mensagem)
       VALUES ($1,$2,'points',$3,$4)`,
      [db.randomUUID(), d.email_usuario, 'Descarte confirmado!',
        `Você ganhou +${d.pontos} pontos pelo descarte de ${d.quantidade}x ${d.item}.`]
    );

    await client.query('COMMIT');
    client.release(); // mesmo motivo acima: soltar antes de usar o pool de novo
    client = null;

    const [descarte] = await db.buscar('descartes', 'WHERE id = ?', [d.id]);
    res.json({ discard: descarte });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    falhaInterna(req, res, err);
  } finally {
    if (client) client.release();
  }
});

module.exports = router;
