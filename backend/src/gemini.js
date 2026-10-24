// Cliente da API do Google Gemini.
//
// Usa REST com o fetch nativo do Node (>=18) em vez do pacote @google/genai,
// para não acrescentar dependência: o contrato abaixo foi conferido contra o
// discovery document da própria API.
//
// A chave fica só aqui no servidor. Nunca exponha como VITE_*, senão ela vai
// embutida no JavaScript que o navegador baixa.

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

// Alias que acompanha a versão mais recente do Flash-Lite — evita quebrar
// quando o Google renomeia os modelos. Para fixar uma versão específica,
// defina GEMINI_MODEL no .env.
const MODELO_PADRAO = 'gemini-flash-lite-latest';

const TIMEOUT_MS = 30000;

function chave() {
  const k = process.env.GEMINI_API_KEY;
  if (!k) {
    throw Object.assign(
      new Error('GEMINI_API_KEY não configurada no .env do backend'),
      { status: 503 }
    );
  }
  return k;
}

// Traduz o erro da API para algo que o usuário final entenda.
function traduzirErro(status, corpo) {
  const motivo = corpo?.error?.status;
  const detalhe = corpo?.error?.message || '';

  if (status === 400 && detalhe.includes('API key not valid'))
    return { status: 503, msg: 'A chave da API do Gemini é inválida. Confira GEMINI_API_KEY no .env.' };
  if (status === 403)
    // A mensagem da Google aqui é específica e útil (projeto bloqueado, API
    // desabilitada, chave sem escopo) — repassar é melhor que generalizar.
    return { status: 503, msg: `Acesso negado pelo Gemini: ${detalhe}` };
  if (status === 404)
    return { status: 503, msg: `Modelo indisponível: ${detalhe}` };
  if (status === 429)
    return { status: 429, msg: 'Limite de uso do Gemini atingido. Tente de novo em alguns instantes.' };
  if (status >= 500)
    return { status: 502, msg: 'O Gemini está instável no momento. Tente de novo.' };

  return { status: 502, msg: `Erro do Gemini (${motivo || status}): ${detalhe}` };
}

/**
 * Gera uma resposta.
 *
 * @param {object}   opcoes
 * @param {string}   opcoes.mensagem     pergunta atual do usuário
 * @param {Array}    opcoes.historico    turnos anteriores: [{ role: 'user'|'assistant', content }]
 * @param {string}   opcoes.instrucao    instrução de sistema (persona, contexto)
 * @param {boolean}  opcoes.json         exigir resposta em JSON
 * @returns {Promise<string>} texto da resposta
 */
async function gerar({ mensagem, historico = [], instrucao, json = false }) {
  // O Gemini usa 'model' onde o resto do mundo usa 'assistant', e a API é
  // stateless: o histórico inteiro é reenviado a cada chamada.
  const contents = [
    ...historico.map((t) => ({
      role: t.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: t.content }],
    })),
    { role: 'user', parts: [{ text: mensagem }] },
  ];

  const corpo = {
    contents,
    generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
  };
  if (instrucao) corpo.systemInstruction = { parts: [{ text: instrucao }] };
  if (json) corpo.generationConfig.responseMimeType = 'application/json';

  const modelo = process.env.GEMINI_MODEL || MODELO_PADRAO;
  const controle = new AbortController();
  const expira = setTimeout(() => controle.abort(), TIMEOUT_MS);

  let resposta;
  try {
    resposta = await fetch(`${BASE}/models/${modelo}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave() },
      body: JSON.stringify(corpo),
      signal: controle.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError')
      throw Object.assign(new Error('O Gemini demorou demais para responder.'), { status: 504 });
    throw err;
  } finally {
    clearTimeout(expira);
  }

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    const { status, msg } = traduzirErro(resposta.status, dados);
    throw Object.assign(new Error(msg), { status });
  }

  const candidato = dados.candidates?.[0];

  // Resposta pode vir vazia por filtro de conteúdo ou por estourar o limite
  // de tokens antes de produzir texto.
  if (!candidato) {
    const bloqueio = dados.promptFeedback?.blockReason;
    throw Object.assign(
      new Error(bloqueio ? `Pergunta bloqueada pelo filtro de conteúdo (${bloqueio}).` : 'O Gemini não retornou resposta.'),
      { status: 502 }
    );
  }

  // Partes marcadas como thought são raciocínio interno do modelo, não resposta.
  const texto = (candidato.content?.parts || [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();

  if (!texto) {
    const motivo = candidato.finishReason;
    throw Object.assign(
      new Error(motivo === 'MAX_TOKENS'
        ? 'A resposta foi cortada por limite de tamanho.'
        : `O Gemini retornou resposta vazia (${motivo || 'sem motivo informado'}).`),
      { status: 502 }
    );
  }

  return texto;
}

// Lista os modelos ativos na conta — usado pelo script npm run gemini:modelos.
async function listarModelos() {
  const resposta = await fetch(`${BASE}/models?pageSize=100`, {
    headers: { 'x-goog-api-key': chave() },
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const { msg } = traduzirErro(resposta.status, dados);
    throw new Error(msg);
  }
  return (dados.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => ({
      id: m.name.replace(/^models\//, ''),
      nome: m.displayName,
      entrada: m.inputTokenLimit,
      saida: m.outputTokenLimit,
    }));
}

module.exports = { gerar, listarModelos, MODELO_PADRAO };
