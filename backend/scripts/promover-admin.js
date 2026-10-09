// Torna um usuário existente administrador (ou remove, com --remover).
//   node backend/scripts/promover-admin.js email@exemplo.com
//   node backend/scripts/promover-admin.js email@exemplo.com --remover
const { Client } = require('pg');

const email = process.argv[2];
const remover = process.argv.includes('--remover');
if (!email || !process.env.DATABASE_URL) {
  console.error('Uso: defina DATABASE_URL e passe o e-mail do usuário');
  process.exit(1);
}

(async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  const r = await client.query('UPDATE usuarios SET papel = $1 WHERE email = $2', [
    remover ? 'usuario' : 'admin',
    email,
  ]);
  console.log(
    r.rowCount
      ? `${email} agora é ${remover ? 'usuário comum' : 'admin'}`
      : `Nenhum usuário com o e-mail ${email}`
  );
  await client.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
