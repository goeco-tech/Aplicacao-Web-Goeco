const router = require('express').Router();
const auth = require('../middleware/auth');
const cfg = require('../config');
const { perguntar } = require('../gemini');

const MAX_PROMPT = 8000;
// Só os turnos mais recentes: a conta de tokens não cresce sem limite e um
// histórico enorme não vira atalho para gastar a cota da chave.
const MAX_HISTORICO = 20;
const MAX_TURNO = 4000;

// As instruções de sistema ficam aqui, não no navegador. Se viessem do
// cliente, qualquer conta (o cadastro é livre) usaria a chave do Gemini para
// o que quisesse — o cliente escolhe um modo, não escreve a instrução.
const MODOS = {
  suporte: {
    json: false,
    historico: true,
    instrucao: `Você é um assistente de suporte da plataforma GO-ECO, um marketplace sustentável de eletrônicos. Responda de forma amigável e útil em português.

Contexto sobre GO-ECO:
- Plataforma de reciclagem e negociação de eletrônicos usados
- Usuários ganham ecopontos por descartes e atividades
- Sistema de gamificação com níveis (Bronze, Prata, Ouro, Platina, Eco Master)
- Comunidade para compartilhar ações sustentáveis
- Mapa de pontos de coleta (Ecopontos)

Responda de forma concisa, amigável e com emojis. Escreva em texto simples, sem Markdown: nada de asteriscos, # ou marcadores de lista — o chat mostra o texto como está.

Nunca invente dados concretos, como endereço de ecoponto, pontuação de um usuário ou preço de produto: oriente a pessoa a conferir na aba correspondente. Se a pergunta fugir de reciclagem, meio ambiente ou da plataforma, diga com gentileza que você só ajuda com esses assuntos.`,
  },
  descarte: {
    json: true,
    // Análise avulsa de um item: histórico não serve e só abriria espaço
    // para o cliente injetar falas falsas do modelo.
    historico: false,
    instrucao: `Você é o Assistente de Descarte Sustentável do GO-ECO. O usuário informa um item que quer descartar.

Responda OBRIGATORIAMENTE neste formato JSON exato:
{
  "item_name": "nome do item identificado",
  "category": "categoria (Smartphone/Computador/Bateria/Acessório/Eletrodoméstico/Display/Periférico/Outro)",
  "risk_level": "Alto/Médio/Baixo",
  "risk_description": "descrição curta do risco ambiental em 1-2 frases",
  "how_to_discard": ["passo 1", "passo 2", "passo 3"],
  "materials": ["material 1", "material 2", "material 3"],
  "eco_tip": "dica ecológica curta e motivacional",
  "can_reuse": true/false,
  "reuse_suggestion": "sugestão de reutilização se aplicável"
}`,
  },
};

// Limite simples por usuário (melhor esforço: em serverless cada instância tem
// a própria memória, então isso freia abuso casual, não é um limite rígido).
const JANELA_MS = 60 * 1000;
const MAX_POR_JANELA = 15;
const usos = new Map();

function dentroDoLimite(chave) {
  const agora = Date.now();
  const recentes = (usos.get(chave) || []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAX_POR_JANELA) {
    usos.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  usos.set(chave, recentes);
  return true;
}

// POST /api/llm  { modo, prompt, history? } -> { text }
// modo: 'suporte' (chat, texto) ou 'descarte' (Assistente, JSON).
// A chave vem da tela de admin (tabela configuracoes) ou de GEMINI_API_KEY.
// Nunca vai para o navegador.
router.post('/', auth, async (req, res) => {
  const { modo = 'suporte', prompt, history } = req.body;
  const preset = Object.hasOwn(MODOS, modo) ? MODOS[modo] : null;
  if (!preset) return res.status(400).json({ error: 'modo inválido' });
  if (typeof prompt !== 'string' || !prompt.trim())
    return res.status(400).json({ error: 'prompt é obrigatório' });
  if (prompt.length > MAX_PROMPT)
    return res.status(413).json({ error: 'prompt muito longo' });

  const historico = Array.isArray(history)
    ? history
        .filter((t) => t && typeof t.content === 'string' && t.content.trim())
        .slice(-MAX_HISTORICO)
        .map((t) => ({
          role: t.role === 'assistant' ? 'assistant' : 'user',
          content: t.content.slice(0, MAX_TURNO),
        }))
    : [];
  // A conversa precisa começar pelo usuário. A saudação inicial do chat é só
  // de interface e chegaria aqui como primeiro turno do assistente.
  while (historico.length && historico[0].role === 'assistant') historico.shift();

  const { chave } = await cfg.chaveGemini();
  if (!chave) return res.status(503).json({ error: 'Assistente não configurado' });

  if (!dentroDoLimite(req.user.id))
    return res.status(429).json({ error: 'Muitas mensagens. Aguarde um minuto.' });

  try {
    const r = await perguntar({
      chave,
      modelo: await cfg.modeloGemini(),
      prompt,
      historico: preset.historico ? historico : [],
      instrucao: preset.instrucao,
      json: preset.json,
    });
    if (!r.ok) {
      // O motivo real fica no log (e aparece no botão "testar" do admin);
      // o usuário final recebe uma mensagem genérica.
      console.error('Gemini', r.status, r.motivo);
      return res.status(502).json({ error: 'Falha ao consultar o assistente' });
    }
    res.json({ text: r.text });
  } catch (err) {
    console.error('LLM', err.message);
    res.status(502).json({ error: 'Falha ao consultar o assistente' });
  }
});

module.exports = router;
