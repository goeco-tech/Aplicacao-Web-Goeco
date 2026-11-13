// Cadastro de um item reconhecido dentro de uma sessão da lixeira (conta ↔ dispositivo).
// Usado pela lixeira (chave/admin, por id da sessão) e pelo celular do usuário (pela
// própria conta). O descarte nasce JÁ CONFIRMADO, soma os pontos e renova a sessão.

const db = require('./db');
const { aplicarConfirmacao } = require('./descartes');

const SESSAO_MIN = 5; // sem atividade por tanto tempo, a sessão expira

// Procura a sessão ativa por `sessaoId` OU pela conta (`email`: a mais recente).
// `ecopontoDoDispositivo`: se informado, só aceita sessões desse ecoponto.
// `quem`: quem confirmou (ex.: "lixeira:<id>", "simulador:<email>", "usuario:<email>").
// → { ok: true, discardId, ... } | { ok: false, status, error }
// `codigo`: identificador ÚNICO do descarte. Se já existir, o cadastro é recusado (409):
// é assim que uma mesma foto identificada não vale duas vezes.
async function registrarItem({ sessaoId, email, entrada, qtd, quem, ecopontoDoDispositivo = null, codigo = null }) {
  const pontos = entrada.points * qtd;
  const peso = Math.round(entrada.weight_kg * qtd * 100) / 100;
  const co2 = Math.round(entrada.co2 * qtd * 100) / 100;
  const id = db.randomUUID();

  let client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // FOR UPDATE: se a sessão for encerrada ao mesmo tempo, um dos dois espera o outro.
    const { rows: [sessao] } = await client.query(
      `SELECT s.id, s.email_usuario, s.ecoponto_id, e.nome AS ecoponto_nome
         FROM sessoes_lixeira s LEFT JOIN ecopontos e ON e.id = s.ecoponto_id
        WHERE ${sessaoId ? 's.id = $1' : 's.email_usuario = $1'}
          AND s.status = 'ativa' AND s.data_expiracao > NOW()
        ORDER BY s.data_criacao DESC LIMIT 1
        FOR UPDATE OF s`,
      [sessaoId || email]
    );

    // Na Vercel o pool tem 1 conexão (db.js): soltar o client ANTES de responder ou de
    // usar o pool de novo, senão a requisição trava (504).
    const recusar = async (status, error) => {
      await client.query('ROLLBACK').catch(() => {});
      client.release();
      client = null;
      return { ok: false, status, error };
    };
    if (!sessao) return await recusar(410, 'Sessão encerrada ou expirada. Escaneie o QR da lixeira de novo.');
    if (ecopontoDoDispositivo && sessao.ecoponto_id !== ecopontoDoDispositivo)
      return await recusar(403, 'Esta sessão pertence a outra lixeira');

    try {
      await client.query(
        `INSERT INTO descartes
           (id, email_usuario, codigo_item, item, categoria, quantidade, peso_kg, pontos, co2_evitado_kg,
            ecoponto_id, nome_ecoponto, status, codigo, qtd_reconhecida, data_confirmacao, confirmado_por, sessao_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'confirmado',$12,$6,NOW(),$13,$14)`,
        [id, sessao.email_usuario, entrada.code, entrada.item, entrada.category, qtd, peso, pontos, co2,
          sessao.ecoponto_id, sessao.ecoponto_nome, codigo || `SES-${id}`, quem, sessao.id]
      );
    } catch (err) {
      if (err.code === '23505') return await recusar(409, 'Esta foto já foi cadastrada. Mostre o item à câmera de novo.');
      throw err;
    }
    await aplicarConfirmacao(client, { email_usuario: sessao.email_usuario, pontos, quantidade: qtd, peso_kg: peso, co2_evitado_kg: co2, item: entrada.item }, db.randomUUID);
    await client.query(
      `UPDATE sessoes_lixeira SET data_expiracao = NOW() + INTERVAL '${SESSAO_MIN} minutes' WHERE id = $1`,
      [sessao.id]
    );
    await client.query('COMMIT');
    client.release();
    client = null;

    const [atual] = await db.buscar('usuarios', 'WHERE email = ?', [sessao.email_usuario]);
    return {
      ok: true,
      body: {
        ok: true,
        discard_id: id,
        item: entrada.item,
        quantity: qtd,
        points: pontos,
        user: { name: atual?.display_name || atual?.full_name || '', total_points: atual?.points ?? null },
      },
    };
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    if (client) client.release();
  }
}

module.exports = { SESSAO_MIN, registrarItem };
