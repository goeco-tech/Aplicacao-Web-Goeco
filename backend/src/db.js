const { Pool, types } = require('pg');
const { randomUUID } = require('crypto');
const { selecao, paraBanco } = require('./mapeamento');

// O pg devolve NUMERIC como string; o frontend chama .toFixed() em preço,
// peso e quantidade, então converte para número.
types.setTypeParser(1700, parseFloat);

// No Supabase use a connection string do pooler (porta 6543) em DATABASE_URL —
// na Vercel cada invocação é uma função curta e conexões diretas se esgotam.
const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        max: process.env.VERCEL ? 1 : 10,
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'goeco',
        max: 10,
      }
);

// Mantém os `?` das rotas e troca por $1, $2... que o Postgres exige.
function numerar(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

async function query(sql, params = []) {
  const { rows } = await pool.query(numerar(sql), params);
  return rows;
}

// Consulta uma tabela devolvendo as colunas já com os nomes que a API usa.
// `resto` recebe o WHERE/ORDER BY/LIMIT; `apelido` dá um alias à tabela.
async function buscar(tabela, resto = '', params = [], apelido = '') {
  const de = apelido ? `"${tabela}" ${apelido}` : `"${tabela}"`;
  return query(`SELECT ${selecao(tabela, apelido)} FROM ${de} ${resto}`, params);
}

// Insere e relê a linha pelo id, já traduzida. O id é gerado aqui.
// Recebe os dados com os nomes da API e traduz para as colunas do banco.
async function insert(tabela, dados) {
  const id = dados.id || randomUUID();
  const linha = { ...paraBanco(tabela, dados), id };
  const cols = Object.keys(linha);

  await query(
    `INSERT INTO "${tabela}" (${cols.map((c) => `"${c}"`).join(',')})
     VALUES (${cols.map(() => '?').join(',')})`,
    cols.map((c) => linha[c])
  );

  const encontrado = await buscar(tabela, 'WHERE id = ?', [id]);
  return encontrado[0];
}

// Atualiza pelos nomes da API e devolve a linha já traduzida.
async function atualizar(tabela, id, dados, condicaoExtra = '', paramsExtra = []) {
  const linha = paraBanco(tabela, dados);
  const cols = Object.keys(linha);
  if (!cols.length) return null;

  await query(
    `UPDATE "${tabela}" SET ${cols.map((c) => `"${c}" = ?`).join(', ')}
     WHERE id = ? ${condicaoExtra}`,
    [...cols.map((c) => linha[c]), id, ...paramsExtra]
  );

  const encontrado = await buscar(tabela, 'WHERE id = ?', [id]);
  return encontrado[0] || null;
}

// Timestamp em ISO, que o Postgres aceita direto em TIMESTAMPTZ.
const agora = () => new Date().toISOString();

module.exports = { query, buscar, insert, atualizar, pool, randomUUID, agora };
