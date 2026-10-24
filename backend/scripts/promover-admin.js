// Torna um usuário existente administrador (ou remove, com --remover).
//   node backend/scripts/promover-admin.js email@exemplo.com
//   node backend/scripts/promover-admin.js email@exemplo.com --remover
//
// É o único jeito de criar admin. Exige DATABASE_URL, então só quem tem
// acesso ao banco consegue — ao contrário de uma promoção automática por
// e-mail, que qualquer um poderia disparar se cadastrando com esse e-mail.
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
  const { rows } = await client.query(
    'SELECT id, email, nome_completo, data_criacao FROM usuarios WHERE lower(email) = lower($1)',
    [email]
  );
  const descreve = (u) =>
    `${u.email} (${u.nome_completo}, cadastrado em ${u.data_criacao.toISOString().slice(0, 10)})`;

  // O cadastro diferencia maiúsculas: GoEco@ e goeco@ podem ser contas
  // distintas, e uma delas pode ser de outra pessoa. Com mais de uma, só vale
  // o e-mail escrito exatamente como está cadastrado.
  const exato = rows.filter((u) => u.email === email);
  const alvo = exato.length === 1 ? exato[0] : rows.length === 1 ? rows[0] : null;

  if (!rows.length) {
    console.log(`Nenhum usuário com o e-mail ${email}`);
  } else if (!alvo) {
    console.error('Há mais de uma conta com esse e-mail (maiúsculas/minúsculas diferentes):');
    for (const u of rows) console.error(`  ${descreve(u)}`);
    console.error('Nada foi alterado. Rode de novo com o e-mail exatamente como está cadastrado.');
    process.exitCode = 1;
  } else {
    await client.query('UPDATE usuarios SET papel = $1 WHERE id = $2', [remover ? 'usuario' : 'admin', alvo.id]);
    // Mostra a conta alterada para quem rodou conferir que é a pessoa certa.
    console.log(`${descreve(alvo)} agora é ${remover ? 'usuário comum' : 'admin'}`);
    const outras = rows.filter((u) => u.id !== alvo.id);
    if (outras.length) {
      console.log('Atenção: existem contas parecidas que NÃO foram alteradas:');
      for (const u of outras) console.log(`  ${descreve(u)}`);
    }
  }
  await client.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
