// Regras compartilhadas dos descartes: catálogo de pontos e a gravação que
// acontece quando um descarte é confirmado (por admin ou pela lixeira).

// Pontos, CO₂ e peso por unidade. Fica no servidor: o navegador só escolhe o
// item e a quantidade, nunca os pontos (o mesmo quadro aparece no Assistente).
// Os `code` são também o vocabulário que a lixeira usa ao reconhecer um item.
const CATALOGO = [
  { code: 'pilha',       item: 'Pilha / Bateria pequena', category: 'Bateria',        points: 10,  co2: 0.05, weight_kg: 0.05 },
  { code: 'carregador',  item: 'Carregador / Cabo',       category: 'Acessório',      points: 15,  co2: 0.1,  weight_kg: 0.15 },
  { code: 'celular',     item: 'Celular / Smartphone',    category: 'Smartphone',     points: 50,  co2: 0.5,  weight_kg: 0.2 },
  { code: 'tablet',      item: 'Tablet',                  category: 'Tablet',         points: 60,  co2: 0.6,  weight_kg: 0.5 },
  { code: 'notebook',    item: 'Notebook / Laptop',       category: 'Computador',     points: 100, co2: 1.2,  weight_kg: 2.5 },
  { code: 'desktop',     item: 'Computador Desktop',      category: 'Computador',     points: 120, co2: 1.5,  weight_kg: 8 },
  { code: 'monitor',     item: 'Monitor / TV até 32"',    category: 'Display',        points: 80,  co2: 0.9,  weight_kg: 5 },
  { code: 'tv',          item: 'TV / Monitor grande',     category: 'Display',        points: 130, co2: 1.8,  weight_kg: 12 },
  { code: 'impressora',  item: 'Impressora / Scanner',    category: 'Periférico',     points: 70,  co2: 0.8,  weight_kg: 6 },
  { code: 'console',     item: 'Console de videogame',    category: 'Entretenimento', points: 90,  co2: 1.0,  weight_kg: 3 },
];

const MAX_POR_REGISTRO = 20;
// A lixeira só confirma descartes registrados nos últimos N minutos: o usuário
// registra no site junto à lixeira e deposita logo em seguida.
const JANELA_LIXEIRA_MIN = 30;

// Soma pontos, peso, CO₂ e nº de descartes no perfil do dono e avisa por
// notificação. Roda DENTRO da transação do `client`; quem chama faz o COMMIT.
// `d` é a linha do descarte com as colunas do banco (email_usuario, pontos, ...).
async function aplicarConfirmacao(client, d, randomUUID) {
  await client.query(
    `UPDATE usuarios
        SET pontos = pontos + $1,
            total_descartes = total_descartes + $2,
            peso_total_kg = peso_total_kg + $3,
            co2_evitado_kg = co2_evitado_kg + $4,
            data_atualizacao = NOW()
      WHERE email = $5`,
    [d.pontos, d.quantidade, d.peso_kg, d.co2_evitado_kg, d.email_usuario]
  );

  await client.query(
    `INSERT INTO notificacoes (id, email_usuario, tipo, titulo, mensagem)
     VALUES ($1,$2,'points',$3,$4)`,
    [randomUUID(), d.email_usuario, 'Descarte confirmado!',
      `Você ganhou +${d.pontos} pontos pelo descarte de ${d.quantidade}x ${d.item}.`]
  );
}

module.exports = { CATALOGO, MAX_POR_REGISTRO, JANELA_LIXEIRA_MIN, aplicarConfirmacao };
