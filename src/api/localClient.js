// API Client - conecta ao backend Node.js/MySQL via REST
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

// ── Integrações (Gemini via backend: POST /api/llm) ────────────────────────
// A chave do Gemini fica só no servidor (GEMINI_API_KEY), nunca no navegador.

const FALLBACK_JSON = {
  item_name: 'Item Eletrônico',
  category: 'Smartphone',
  risk_level: 'Médio',
  risk_description:
    'Contém materiais que podem ser prejudiciais ao meio ambiente se descartados incorretamente.',
  how_to_discard: [
    'Procure um ecoponto próximo usando o mapa da plataforma',
    'Entregue o item ao ponto de coleta credenciado',
    'Solicite o comprovante de descarte responsável',
  ],
  materials: ['Plástico', 'Metal', 'Vidro', 'Lítio'],
  eco_tip: 'Cada descarte correto faz diferença para o planeta! Juntos somos mais fortes.',
  can_reuse: false,
  reuse_suggestion: '',
};

async function invokeLLM({ prompt, response_json_schema }) {
  let text = '';
  let motivo = '';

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
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) text = data.text || '';
    else if (res.status === 401) motivo = 'login';
    else if (res.status === 429) motivo = data.error || 'limite';
    else motivo = 'indisponivel';
  } catch {
    motivo = 'indisponivel';
  }

  if (!text) {
    if (response_json_schema) return FALLBACK_JSON;
    if (motivo === 'login') return 'Faça login para conversar com o assistente GO-ECO. 🌿';
    if (motivo && motivo !== 'indisponivel') return motivo;
    return 'O assistente está indisponível no momento. Tente novamente em instantes. 🌿';
  }

  if (response_json_schema) {
    try {
      const match = text.match(/{[sS]*}/);
      return match ? JSON.parse(match[0]) : FALLBACK_JSON;
    } catch {
      return FALLBACK_JSON;
    }
  }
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
