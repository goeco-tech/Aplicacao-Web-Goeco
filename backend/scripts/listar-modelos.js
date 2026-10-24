// Diagnóstico da configuração do Gemini.
// Uso: npm run gemini:modelos
//
// Faz duas coisas: lista os modelos da conta e tenta de fato gerar uma
// resposta com o modelo configurado. Os dois passos são necessários porque
// o endpoint de listagem às vezes devolve modelos que o generateContent
// recusa — só a chamada real confirma que está tudo certo.
require('dotenv').config();
const { gerar, listarModelos, MODELO_PADRAO } = require('../src/gemini');

const modeloAtual = process.env.GEMINI_MODEL || MODELO_PADRAO;

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error('\nGEMINI_API_KEY não está no .env do backend.');
    console.error('Pegue a chave em https://aistudio.google.com/apikey\n');
    process.exit(1);
  }

  console.log(`\nModelo configurado: ${modeloAtual}\n`);

  console.log('1. Testando uma chamada real...');
  try {
    const resposta = await gerar({ mensagem: 'Responda apenas: funcionando' });
    console.log(`   OK — o Gemini respondeu: "${resposta.slice(0, 60)}"\n`);
    console.log('Tudo certo. O chat já responde pelo Gemini.\n');
    return;
  } catch (err) {
    console.log(`   FALHOU — ${err.message}\n`);
  }

  console.log('2. Listando os modelos da conta...');
  try {
    const modelos = await listarModelos();
    if (!modelos.length) {
      console.log('   Nenhum modelo com generateContent nesta chave.\n');
      return;
    }
    console.log(`   ${modelos.length} modelos listados:\n`);
    for (const m of modelos) console.log(`     ${m.id}`);
    console.log(`\nSe o modelo acima existe na lista mas a chamada falhou com`);
    console.log(`"denied access", o bloqueio é no projeto do Google, não no código.`);
    console.log(`Para trocar de modelo, defina GEMINI_MODEL no .env.\n`);
  } catch (err) {
    console.error(`   FALHOU — ${err.message}\n`);
    process.exit(1);
  }
}

main();
