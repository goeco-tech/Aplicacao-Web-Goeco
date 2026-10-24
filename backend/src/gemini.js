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
  maxTokens = 1024,
}) {
  // A API é stateless: o histórico inteiro vai a cada chamada. E o Gemini
  // chama de "model" o papel que o resto do mundo chama de "assistant".
  const contents = [
    ...historico.map((t) => ({
      role: t.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(t.content) }],
    })),
    { role: 'user', parts: [{ text: prompt }] },
  ];

  const corpo = { contents, generationConfig: { maxOutputTokens: maxTokens } };
  if (instrucao) corpo.systemInstruction = { parts: [{ text: instrucao }] };
  if (json) corpo.generationConfig.responseMimeType = 'application/json';

  const controle = new AbortController();
  const expira = setTimeout(() => controle.abort(), TIMEOUT_MS);
  let r;
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': chave, 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: controle.signal,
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

  const data = await r.json().catch(() => ({}));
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

  return { ok: true, text };
}

module.exports = { perguntar };
