// Resposta padrão para falha inesperada (banco fora do ar, bug, etc.).
// A mensagem crua fica só no log: ela pode trazer o endereço do banco ou o
// nome do projeto no Supabase, e na tela não ajuda o usuário em nada.
function falhaInterna(req, res, err) {
  console.error(`${req.method} ${req.originalUrl}`, err.message);
  res.status(500).json({ error: 'Erro no servidor. Tente novamente em instantes.' });
}

module.exports = { falhaInterna };
