// Lista os modelos do Gemini ativos na sua conta.
// Uso: npm run gemini:modelos
require('dotenv').config();
const { listarModelos, MODELO_PADRAO } = require('../src/gemini');

listarModelos()
  .then((modelos) => {
    if (!modelos.length) return console.log('Nenhum modelo com generateContent disponível nesta chave.');
    console.log(`\nModelos disponíveis (${modelos.length}):\n`);
    for (const m of modelos) {
      const atual = m.id === (process.env.GEMINI_MODEL || MODELO_PADRAO) ? '  <-- em uso' : '';
      console.log(`  ${m.id.padEnd(38)} ${String(m.entrada).padStart(9)} tokens entrada${atual}`);
    }
    console.log(`\nPara trocar, defina GEMINI_MODEL no .env.\n`);
  })
  .catch((err) => {
    console.error('\nErro:', err.message, '\n');
    process.exit(1);
  });
