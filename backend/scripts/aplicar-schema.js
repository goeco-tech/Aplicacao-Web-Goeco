// Aplica backend/goeco_postgres.sql no banco apontado por DATABASE_URL.
// ATENÇÃO: o script recria as tabelas (DROP TABLE) e apaga os dados.
//   $env:DATABASE_URL = '<connection string do Supabase>'
//   node backend/scripts/aplicar-schema.js
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL antes de rodar.');
  process.exit(1);
}

(async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  await client.query(fs.readFileSync(path.join(__dirname, '..', 'goeco_postgres.sql'), 'utf8'));
  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM usuarios');
  console.log('Schema aplicado. Usuários:', rows[0].n);
  await client.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
