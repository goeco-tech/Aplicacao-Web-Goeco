const mysql = require('mysql2/promise');
const { randomUUID } = require('crypto');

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

// MySQL não tem RETURNING: insere e relê a linha pelo id gerado.
async function insert(table, data) {
  const id = data.id || randomUUID();
  const row = { ...data, id };
  const cols = Object.keys(row);
  const sql = `INSERT INTO \`${table}\` (${cols.map((c) => `\`${c}\``).join(',')})
               VALUES (${cols.map(() => '?').join(',')})`;
  await query(sql, cols.map((c) => row[c]));
  const found = await query(`SELECT * FROM \`${table}\` WHERE id = ?`, [id]);
  return found[0];
}

// DATETIME no formato que o MySQL aceita ('YYYY-MM-DD HH:MM:SS')
const agora = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

module.exports = { query, insert, pool, randomUUID, agora };
