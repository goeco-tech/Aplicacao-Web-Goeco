// Aplica um arquivo .sql de backend/migracoes no banco apontado por DATABASE_URL.
//   node backend/scripts/aplicar-migracao.js backend/migracoes/001_admin.sql
const fs = require('fs');
const { Client } = require('pg');

const arquivo = process.argv[2];
if (!arquivo || !process.env.DATABASE_URL) {
  console.error('Uso: defina DATABASE_URL e passe o arquivo .sql');
  process.exit(1);
}

(async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  await client.query(fs.readFileSync(arquivo, 'utf8'));
  console.log('Migração aplicada:', arquivo);
  await client.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
