const mysql = require('mysql2/promise');
const { randomUUID } = require('crypto');
const { selecao, paraBanco, ajustarBooleanos } = require('./mapeamento');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'goeco',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Sem isto o mysql2 devolve DECIMAL como string e o frontend quebra
  // ao chamar .toFixed() em preço, peso e quantidade.
  decimalNumbers: true,
});

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

// Consulta uma tabela devolvendo as colunas já com os nomes que a API usa.
// `resto` recebe o WHERE/ORDER BY/LIMIT; `apelido` dá um alias à tabela.
async function buscar(tabela, resto = '', params = [], apelido = '') {
  const de = apelido ? `\`${tabela}\` ${apelido}` : `\`${tabela}\``;
  const rows = await query(`SELECT ${selecao(tabela, apelido)} FROM ${de} ${resto}`, params);
  return rows.map((r) => ajustarBooleanos(tabela, r));
}

// MySQL não tem RETURNING: insere e relê a linha pelo id gerado.
// Recebe os dados com os nomes da API e traduz para as colunas do banco.
async function insert(tabela, dados) {
  const id = dados.id || randomUUID();
  const linha = { ...paraBanco(tabela, dados), id };
  const cols = Object.keys(linha);

  await query(
    `INSERT INTO \`${tabela}\` (${cols.map((c) => `\`${c}\``).join(',')})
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
    `UPDATE \`${tabela}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(', ')}
     WHERE id = ? ${condicaoExtra}`,
    [...cols.map((c) => linha[c]), id, ...paramsExtra]
  );

  const encontrado = await buscar(tabela, 'WHERE id = ?', [id]);
  return encontrado[0] || null;
}

// DATETIME no formato que o MySQL aceita ('YYYY-MM-DD HH:MM:SS')
const agora = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

module.exports = { query, buscar, insert, atualizar, pool, randomUUID, agora };
