// Chamada ao Google Gemini (generateContent).
// Devolve { ok: true, text } ou { ok: false, status, motivo } — nunca lança.

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

// Sem isto, uma resposta que trave segura a função até a Vercel derrubá-la,
// e o usuário recebe um 504 genérico em vez de uma mensagem.
const TIMEOUT_MS = 25000;

async function perguntar({
  chave,
  modelo,
  prompt,
  historico = [],
  instrucao,
  json = false,
  // Foto opcional enviada junto da pergunta: { mimeType, data } com `data` em base64.
  imagem = null,
  // O teto inclui os tokens que modelos "pensantes" gastam raciocinando; com
  // 1024 a resposta podia sair cortada antes de terminar.
  maxTokens = 2048,
}) {
  // A API é stateless: o histórico inteiro vai a cada chamada. E o Gemini
  // chama de "model" o papel que o resto do mundo chama de "assistant".
  // Falas seguidas do mesmo papel (ex.: a pergunta que falhou e a nova) vão
  // juntas num só turno, para a conversa alternar usuário e modelo.
  const contents = [];
  for (const t of [...historico, { role: 'user', content: prompt }]) {
    const role = t.role === 'assistant' ? 'model' : 'user';
    const parte = { text: String(t.content) };
    const anterior = contents.at(-1);
    if (anterior?.role === role) anterior.parts.push(parte);
    else contents.push({ role, parts: [parte] });
  }

  if (imagem) contents.at(-1).parts.push({ inlineData: { mimeType: imagem.mimeType, data: imagem.data } });

  const corpo = { contents, generationConfig: { maxOutputTokens: maxTokens } };
  if (instrucao) corpo.systemInstruction = { parts: [{ text: instrucao }] };
  if (json) corpo.generationConfig.responseMimeType = 'application/json';

  const controle = new AbortController();
  const expira = setTimeout(() => controle.abort(), TIMEOUT_MS);
  let r;
  let data;
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': chave, 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: controle.signal,
    });
    // O corpo precisa ficar sob o mesmo timeout: o fetch resolve assim que
    // chegam os cabeçalhos, e um corpo que trave seguraria a função sem limite.
    data = await r.json().catch((err) => {
      if (err.name === 'AbortError') throw err;
      return {};
    });
  } catch (err) {
    return {
      ok: false,
      status: 504,
      motivo: err.name === 'AbortError' ? 'O Gemini demorou demais para responder' : err.message,
    };
  } finally {
    clearTimeout(expira);
  }

  if (!r.ok) return { ok: false, status: r.status, motivo: data?.error?.message || `HTTP ${r.status}` };

  const candidato = data.candidates?.[0];
  if (!candidato) {
    const bloqueio = data.promptFeedback?.blockReason;
    return {
      ok: false,
      status: 502,
      motivo: bloqueio ? `Pergunta bloqueada pelo filtro de conteúdo (${bloqueio})` : 'O Gemini não retornou resposta',
    };
  }

  // Modelos que "pensam" devolvem o raciocínio em partes marcadas como
  // thought — sem filtrar, ele apareceria no meio da resposta ao usuário.
  const text = (candidato.content?.parts || [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();

  if (!text) {
    return {
      ok: false,
      status: 502,
      motivo: candidato.finishReason === 'MAX_TOKENS'
        ? 'A resposta estourou o limite de tokens antes de ficar pronta'
        : `O Gemini retornou resposta vazia (${candidato.finishReason || 'sem motivo informado'})`,
    };
  }

  // JSON cortado no meio não serve para nada; melhor falhar com o motivo certo
  // no log do que mostrar "formato inesperado". Texto cortado ainda é útil.
  if (json && candidato.finishReason === 'MAX_TOKENS')
    return { ok: false, status: 502, motivo: 'A resposta estourou o limite de tokens antes de ficar pronta' };

  return { ok: true, text };
}

module.exports = { perguntar };
