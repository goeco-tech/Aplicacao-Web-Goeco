const router = require('express').Router();
const { falhaInterna } = require('../erro');
const db = require('../db');
const auth = require('../middleware/auth');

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
const arredondar = (n) => Math.round(n * 100) / 100;

// GET /api/discards/catalog
router.get('/catalog', auth, (req, res) => res.json(CATALOGO));

// GET /api/discards  — histórico do usuário logado
router.get('/', auth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  try {
    res.json(await db.buscar(
      'descartes',
      `WHERE email_usuario = ? ORDER BY data_criacao DESC LIMIT ${limit}`,
      [req.user.email]
    ));
  } catch (err) {
    falhaInterna(req, res, err);
  }
});

// POST /api/discards  { item_code, quantity, eco_point_id? }
// Grava o descarte e soma pontos, peso, CO₂ e nº de descartes no perfil, tudo
// na mesma transação: ou o usuário recebe tudo, ou nada.
router.post('/', auth, async (req, res) => {
  const { item_code, eco_point_id } = req.body;
  const quantidade = Number(req.body.quantity ?? 1);

  const entrada = CATALOGO.find((c) => c.code === item_code);
  if (!entrada) return res.status(400).json({ error: 'Escolha o tipo de item descartado' });
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_POR_REGISTRO)
    return res.status(400).json({ error: `Quantidade deve ser de 1 a ${MAX_POR_REGISTRO}` });

  const pontos = entrada.points * quantidade;
  const peso = arredondar(entrada.weight_kg * quantidade);
  const co2 = arredondar(entrada.co2 * quantidade);

  let client;
  try {
    let ecoponto = null;
    if (eco_point_id) {
      const achados = await db.buscar('ecopontos', 'WHERE id = ?', [eco_point_id]);
      if (!achados.length) return res.status(400).json({ error: 'Ecoponto não encontrado' });
      ecoponto = achados[0];
    }

    await db.query('SELECT 1'); // garante as migrações antes de abrir a transação
    client = await db.pool.connect();
    await client.query('BEGIN');

    const id = db.randomUUID();
    await client.query(
      `INSERT INTO descartes
         (id, email_usuario, codigo_item, item, categoria, quantidade, peso_kg, pontos, co2_evitado_kg, ecoponto_id, nome_ecoponto)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [id, req.user.email, entrada.code, entrada.item, entrada.category, quantidade, peso, pontos, co2,
        ecoponto?.id || null, ecoponto?.name || null]
    );

    const { rowCount } = await client.query(
      `UPDATE usuarios
          SET pontos = pontos + $1,
              total_descartes = total_descartes + $2,
              peso_total_kg = peso_total_kg + $3,
              co2_evitado_kg = co2_evitado_kg + $4,
              data_atualizacao = NOW()
        WHERE id = $5`,
      [pontos, quantidade, peso, co2, req.user.id]
    );
    if (!rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    await client.query(
      `INSERT INTO notificacoes (id, email_usuario, tipo, titulo, mensagem)
       VALUES ($1,$2,'points',$3,$4)`,
      [db.randomUUID(), req.user.email, 'Descarte registrado!',
        `Você ganhou +${pontos} pontos descartando ${quantidade}x ${entrada.item}.`]
    );

    await client.query('COMMIT');

    const [descarte] = await db.buscar('descartes', 'WHERE id = ?', [id]);
    const [usuario] = await db.buscar('usuarios', 'WHERE id = ?', [req.user.id]);
    const { password_hash, ...user } = usuario;
    res.status(201).json({ discard: descarte, user });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    falhaInterna(req, res, err);
  } finally {
    if (client) client.release();
  }
});

module.exports = router;
