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

// ── Integrações (Anthropic direto no browser) ─────────────────────────────────

async function invokeLLM({ prompt, response_json_schema }) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  if (!apiKey) {
    if (response_json_schema) {
      return {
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
    }
    return 'Olá! Sou o assistente GO-ECO. Para respostas completas via IA, configure a variável VITE_ANTHROPIC_API_KEY no arquivo .env.local. Posso ajudá-lo com informações sobre reciclagem, ecopontos e o sistema de pontos da plataforma!';
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-client': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const data = await res.json();
  const text = data.content?.[0]?.text || '';

  if (response_json_schema) {
    try {
      const match = text.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : {};
    } catch {
      return {};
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
