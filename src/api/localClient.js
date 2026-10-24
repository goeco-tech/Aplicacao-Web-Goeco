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

// ── Integrações ───────────────────────────────────────────────────────────────

// Conversa com o Gemini através de /api/chat. A chave da API fica no backend:
// qualquer variável VITE_* é embutida no bundle e fica visível no navegador.
//
// `modo` escolhe a persona, que é definida no servidor (backend/src/routes/chat.js):
//   'suporte'  → resposta em texto, para o ChatBot
//   'descarte' → resposta em JSON, para o EcoAssistant
async function invokeLLM({ message, modo = 'suporte', history = [] }) {
  const { reply } = await apiFetch('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ modo, message, history }),
  });

  if (modo !== 'descarte') return reply;

  // Com responseMimeType application/json o Gemini devolve JSON puro, mas
  // uma cerca de markdown ainda aparece de vez em quando.
  try {
    return JSON.parse(reply.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw new Error('O assistente devolveu uma resposta em formato inesperado.');
  }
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
