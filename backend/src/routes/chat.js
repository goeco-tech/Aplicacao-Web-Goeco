const router = require('express').Router();
const gemini = require('../gemini');

// As personas ficam no servidor, não no React. Assim o endpoint não pode ser
// usado como um proxy aberto do Gemini com prompt arbitrário — o cliente
// escolhe um modo, não escreve a instrução.
const MODOS = {
  suporte: {
    json: false,
    instrucao: `Você é o assistente de suporte do GO-ECO, uma plataforma brasileira de descarte
consciente de eletrônicos. Responda sempre em português do Brasil, de forma amigável, concisa
(no máximo 4 frases) e com no máximo 2 emojis.

Como a plataforma funciona:
- Usuários registram o descarte de eletrônicos em ecopontos e ganham pontos por isso
- Os pontos sobem o nível do usuário: Bronze, Prata (500), Ouro (1500), Platina (3500) e Eco Master (7000)
- Pontos podem ser trocados por recompensas (certificado, cupons, vale-transporte, brindes)
- Há desafios que dão pontos extras ao serem concluídos
- A aba Comunidade é um feed onde as pessoas publicam seus descartes
- A aba Negociação é um marketplace de materiais recicláveis entre usuários
- O Mapa mostra os ecopontos com endereço e nível de ocupação
- O Assistente é uma aba separada que identifica como descartar um item específico

Se perguntarem algo fora do tema (reciclagem, meio ambiente ou a plataforma), diga com
gentileza que você só ajuda com esses assuntos. Nunca invente dados concretos como endereço
de ecoponto, pontuação exata de um usuário ou preço de produto — oriente a pessoa a conferir
na aba correspondente.`,
  },

  descarte: {
    json: true,
    instrucao: `Você é o Assistente de Descarte Sustentável do GO-ECO. O usuário informa um
item eletrônico e você explica como descartá-lo corretamente no Brasil.

Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{
  "item_name": "nome do item identificado",
  "category": "Smartphone|Computador|Bateria|Acessório|Eletrodoméstico|Display|Periférico|Outro",
  "risk_level": "Alto|Médio|Baixo",
  "risk_description": "risco ambiental do descarte incorreto, em 1 ou 2 frases",
  "how_to_discard": ["passo 1", "passo 2", "passo 3"],
  "materials": ["material 1", "material 2", "material 3"],
  "eco_tip": "dica ecológica curta e motivacional",
  "can_reuse": true,
  "reuse_suggestion": "sugestão de reaproveitamento, ou string vazia se can_reuse for false"
}

Tudo em português do Brasil. Se o item não for eletrônico nem eletrodoméstico, preencha
item_name com o que foi informado, category com "Outro" e explique em risk_description que
o GO-ECO trata de lixo eletrônico.`,
  },
};

const LIMITE_MENSAGEM = 2000;
const LIMITE_HISTORICO = 20;

// POST /api/chat  { modo, message, history? }
router.post('/', async (req, res) => {
  const { modo = 'suporte', message, history } = req.body;

  const preset = MODOS[modo];
  if (!preset)
    return res.status(400).json({ error: `Modo inválido. Use: ${Object.keys(MODOS).join(' ou ')}.` });

  if (typeof message !== 'string' || !message.trim())
    return res.status(400).json({ error: 'message é obrigatório' });

  if (message.length > LIMITE_MENSAGEM)
    return res.status(400).json({ error: `Mensagem muito longa (máximo ${LIMITE_MENSAGEM} caracteres).` });

  // Só os últimos turnos, para a conta de tokens não crescer sem limite.
  const historico = Array.isArray(history)
    ? history
        .filter((t) => t && typeof t.content === 'string' && t.content.trim())
        .slice(-LIMITE_HISTORICO)
        .map((t) => ({ role: t.role === 'assistant' ? 'assistant' : 'user', content: t.content }))
    : [];

  try {
    const texto = await gemini.gerar({
      mensagem: message,
      historico,
      instrucao: preset.instrucao,
      json: preset.json,
    });
    res.json({ reply: texto });
  } catch (err) {
    console.error('[chat]', err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
