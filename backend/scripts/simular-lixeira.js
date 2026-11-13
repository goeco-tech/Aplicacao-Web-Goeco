// Simula a lixeira reconhecendo um item, para testar o fluxo sem o hardware.
//
// Uso:
//   node backend/scripts/simular-lixeira.js <chave> <item_code> [quantidade] [url]
//
// Exemplo (contra o servidor local):
//   node backend/scripts/simular-lixeira.js lx_abc123 celular 1
// Exemplo (contra o site publicado):
//   node backend/scripts/simular-lixeira.js lx_abc123 celular 1 https://seu-site.vercel.app
//
// A chave é gerada em Administração → Lixeiras. Códigos de item: pilha,
// carregador, celular, tablet, notebook, desktop, monitor, tv, impressora, console.

const [chave, itemCode, quantidade = '1', url = 'http://localhost:3001'] = process.argv.slice(2);

if (!chave || !itemCode) {
  console.error('Uso: node backend/scripts/simular-lixeira.js <chave> <item_code> [quantidade] [url]');
  process.exit(1);
}

(async () => {
  const res = await fetch(`${url.replace(/\/$/, '')}/api/bin/recognize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Bin-Key': chave },
    body: JSON.stringify({ item_code: itemCode, quantity: Number(quantidade) }),
  });
  const corpo = await res.json().catch(() => ({}));
  console.log(res.status, JSON.stringify(corpo, null, 2));
  process.exit(res.ok ? 0 : 1);
})().catch((err) => {
  console.error('Falha ao chamar o servidor:', err.message);
  process.exit(1);
});
