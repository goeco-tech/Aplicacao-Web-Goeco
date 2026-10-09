// Chamada ao Google Gemini (generateContent). Devolve { ok, text } ou { ok: false, status, motivo }.
async function perguntar({ chave, modelo, prompt, maxTokens = 1024 }) {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
    {
      method: 'POST',
      headers: { 'x-goog-api-key': chave, 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    }
  );
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, motivo: data?.error?.message || `HTTP ${r.status}` };
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  return { ok: true, text };
}

module.exports = { perguntar };
