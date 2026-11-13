// API Client - conecta ao backend Node.js/PostgreSQL via REST
// O Vite proxy encaminha /api/* → http://localhost:3001

const TOKEN_KEY = 'goeco_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = '/login';
    throw Object.assign(new Error('Não autenticado'), { status: 401 });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

// ── Entidade genérica ────────────────────────────────────────────────────────

const ENTITY_ROUTES = {
  User:         'users',
  Post:         'posts',
  Comment:      'comments',
  Challenge:    'challenges',
  EcoPoint:     'ecopoints',
  Follow:       'follows',
  Message:      'messages',
  Conversation: 'conversations',
  Notification: 'notifications',
  Product:      'products',
  RewardItem:   'rewards',
};

function buildQuery(filters, sort, limit) {
  const params = new URLSearchParams();
  if (filters) Object.entries(filters).forEach(([k, v]) => params.set(k, v));
  if (sort) params.set('sort', sort);
  if (limit) params.set('limit', limit);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function createEntityClient(entityName) {
  const route = ENTITY_ROUTES[entityName];
  const base = `/api/${route}`;

  return {
    list: (sort, limit) =>
      apiFetch(`${base}${buildQuery(null, sort, limit)}`),

    filter: (filters, sort, limit) =>
      apiFetch(`${base}${buildQuery(filters, sort, limit)}`),

    get: (id) =>
      apiFetch(`${base}/${id}`),

    create: (data) =>
      apiFetch(base, { method: 'POST', body: JSON.stringify(data) }),

    update: (id, data) =>
      apiFetch(`${base}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    delete: (id) =>
      apiFetch(`${base}/${id}`, { method: 'DELETE' }),
  };
}

// ── Auth ─────────────────────────────────────────────────────────────────────

const auth = {
  isAuthenticated: async () => !!getToken(),

  me: async () => {
    const data = await apiFetch('/api/auth/me');
    return data;
  },

  login: async (email, password) => {
    const { token, user } = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(TOKEN_KEY, token);
    return user;
  },

  register: async (email, password, fullName) => {
    const { token, user } = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
    localStorage.setItem(TOKEN_KEY, token);
    return user;
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = '/login';
  },

  redirectToLogin: () => {
    window.location.href = '/login';
  },

  updateMe: async (update) => {
    const data = await apiFetch('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(update),
    });
    return data;
  },
};

// ── Admin (somente usuários com role 'admin'; o backend confere a cada chamada) ──

const admin = {
  getLLM: () => apiFetch('/api/admin/llm'),
  saveLLM: (data) => apiFetch('/api/admin/llm', { method: 'PUT', body: JSON.stringify(data) }),
  removeLLMKey: () => apiFetch('/api/admin/llm', { method: 'DELETE' }),
  testLLM: () => apiFetch('/api/admin/llm/test', { method: 'POST' }),
};

// ── Descartes (registro na aba DESCARTE; o servidor calcula os pontos) ──────

const discards = {
  catalog: () => apiFetch('/api/discards/catalog'),
  list: (limit) => apiFetch(`/api/discards${limit ? `?limit=${limit}` : ''}`),
  // { item_code, quantity, eco_point_id? } → { discard } (nasce 'pendente', com `code` para o QR)
  create: (data) => apiFetch('/api/discards', { method: 'POST', body: JSON.stringify(data) }),
  cancel: (id) => apiFetch(`/api/discards/${id}`, { method: 'DELETE' }),
  // Conecta a conta à lixeira cujo QR foi escaneado (token do QR da lixeira) e abre a sessão.
  binConnect: (token) => apiFetch('/api/discards/bin-connect', { method: 'POST', body: JSON.stringify({ token }) }),
  // Sessão da lixeira da conta: { session: null | { active, eco_point_name, items, total_points, ... } }
  binSession: () => apiFetch('/api/discards/bin-session'),
  endBinSession: () => apiFetch('/api/discards/bin-session/end', { method: 'POST' }),
  // Com a conta conectada, a câmera do site identifica o objeto e cadastra o descarte.
  binIdentify: (image) => apiFetch('/api/discards/bin-session/identify', { method: 'POST', body: JSON.stringify({ image }) }),
  binItem: (data) => apiFetch('/api/discards/bin-session/item', { method: 'POST', body: JSON.stringify(data) }),
  // Somente admin: conferir e confirmar o código lido do QR no ecoponto.
  lookup: (code) => apiFetch(`/api/discards/lookup/${encodeURIComponent(code)}`),
  confirm: (code) => apiFetch('/api/discards/confirm', { method: 'POST', body: JSON.stringify({ code }) }),
};

// ── Lixeiras (somente admin): QR de cada ecoponto e chave do dispositivo ────

const bin = {
  ecopoints: () => apiFetch('/api/bin/ecopoints'),
  // Devolve { key } uma única vez; no servidor fica só o hash.
  createKey: (id) => apiFetch(`/api/bin/ecopoints/${id}/key`, { method: 'POST' }),
  // Tela da lixeira (simulador, admin): QR de pareamento, sessão conectada e encerramento.
  pairing: (ecoPointId) => apiFetch('/api/bin/pairing', { method: 'POST', body: JSON.stringify({ eco_point_id: ecoPointId }) }),
  currentSession: (ecoPointId) => apiFetch(`/api/bin/session/current?eco_point_id=${encodeURIComponent(ecoPointId)}`),
  sessionEnd: (data) => apiFetch('/api/bin/session/end', { method: 'POST', body: JSON.stringify(data) }),
};

// ── Integrações (Gemini via backend: POST /api/llm) ────────────────────────
// A chave do Gemini fica só no servidor (GEMINI_API_KEY), nunca no navegador.

function mensagemDeFalha(status, data) {
  if (status === 401) return 'Faça login para conversar com o assistente GO-ECO. 🌿';
  if (status === 429) return data.error || 'Muitas mensagens. Aguarde um minuto.';
  // Não é falha passageira: tentar de novo dá o mesmo resultado.
  if (status === 413) return 'Sua mensagem é muito longa. Resuma e envie de novo.';
  return 'O assistente está indisponível no momento. Tente novamente em instantes. 🌿';
}

// Com responseMimeType application/json o Gemini devolve JSON puro, mas às
// vezes ainda o embrulha numa cerca de markdown ou num texto curto.
function extrairJson(texto) {
  const limpo = texto.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try {
    return JSON.parse(limpo);
  } catch {
    const trecho = limpo.match(/\{[\s\S]*\}/);
    if (!trecho) throw new Error('sem objeto JSON');
    return JSON.parse(trecho[0]);
  }
}

// O Gemini às vezes devolve JSON fora do combinado: null, lista, objeto
// vazio, ou um campo que devia ser lista vindo como texto. Sem validar, o
// Assistente trava, mostra um cartão vazio como se fosse análise, ou a tela
// inteira quebra ao chamar .map num texto.
const comoTexto = (v) => (typeof v === 'string' ? v : '');
const comoLista = (v) => {
  if (Array.isArray(v)) return v.filter((x) => typeof x === 'string' && x.trim());
  return typeof v === 'string' && v.trim() ? [v] : [];
};

function normalizarDescarte(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || !comoTexto(obj.item_name).trim())
    throw new Error('resposta sem análise');
  return {
    item_name: obj.item_name.trim(),
    category: comoTexto(obj.category),
    risk_level: comoTexto(obj.risk_level),
    risk_description: comoTexto(obj.risk_description),
    how_to_discard: comoLista(obj.how_to_discard),
    materials: comoLista(obj.materials),
    eco_tip: comoTexto(obj.eco_tip),
    can_reuse: obj.can_reuse === true,
    reuse_suggestion: comoTexto(obj.reuse_suggestion),
  };
}

// modo 'suporte' devolve texto (chat); 'descarte' devolve objeto (Assistente).
// As instruções de cada modo ficam no servidor (backend/src/routes/llm.js).
async function invokeLLM({ modo = 'suporte', prompt, history }) {
  const json = modo === 'descarte';
  let status = 0;
  let data = {};

  try {
    // fetch direto (não apiFetch): um 401 aqui não deve redirecionar para /login,
    // porque o chatbot também aparece na tela de login.
    const token = getToken();
    const res = await fetch('/api/llm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ modo, prompt, history }),
    });
    status = res.status;
    data = await res.json().catch(() => ({}));
  } catch {
    status = 0;
  }

  const text = status >= 200 && status < 300 ? data.text || '' : '';

  if (json) {
    // Falhar de forma visível: devolver um JSON genérico faria o Assistente
    // mostrar "Smartphone" para qualquer item digitado, como se fosse análise.
    if (!text) throw new Error(mensagemDeFalha(status, data));
    try {
      return normalizarDescarte(extrairJson(text));
    } catch {
      throw new Error('O assistente devolveu uma resposta em formato inesperado. Tente de novo.');
    }
  }

  // Na falha, lança em vez de devolver texto: assim quem chama distingue uma
  // resposta do modelo de um aviso de erro — e o aviso não entra no histórico
  // da conversa como se fosse fala do Gemini.
  if (!text) throw new Error(mensagemDeFalha(status, data));
  return text;
}

async function uploadFile({ file }) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve({ file_url: e.target.result });
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

// ── Export ────────────────────────────────────────────────────────────────────

export const base44 = {
  auth,
  admin,
  discards,
  bin,
  entities: Object.fromEntries(
    Object.keys(ENTITY_ROUTES).map((name) => [name, createEntityClient(name)])
  ),
  integrations: {
    Core: {
      InvokeLLM: invokeLLM,
      UploadFile: uploadFile,
    },
  },
};
