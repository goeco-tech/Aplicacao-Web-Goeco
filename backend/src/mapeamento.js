// Ponte entre o banco (português) e a API (inglês).
//
// As telas React mandam e leem os campos em inglês, e o src/api/localClient.js
// repassa o objeto direto, sem traduzir. Então o nome de coluna em português
// só pode existir dentro do banco: toda consulta devolve com apelido em inglês
// e toda escrita é traduzida antes de chegar ao SQL.
//
// Este arquivo é o único lugar que conhece os dois vocabulários. Ao renomear
// uma coluna, mude aqui e em goeco_database.sql — nada mais.

const MAPA = {
  usuarios: {
    id: 'id',
    email: 'email',
    senha_hash: 'password_hash',
    nome_completo: 'full_name',
    nome_exibicao: 'display_name',
    bio: 'bio',
    url_avatar: 'avatar_url',
    url_banner: 'banner_url',
    tipo_vendedor: 'seller_type',
    pontos: 'points',
    total_descartes: 'total_discards',
    peso_total_kg: 'total_weight_kg',
    co2_evitado_kg: 'co2_saved_kg',
    data_criacao: 'created_date',
    data_atualizacao: 'updated_date',
  },

  publicacoes: {
    id: 'id',
    email_autor: 'author_email',
    nome_autor: 'author_name',
    avatar_autor: 'author_avatar',
    nivel_autor: 'author_level',
    conteudo: 'content',
    url_imagem: 'image_url',
    curtidas: 'likes',
    total_curtidas: 'likes_count',
    total_comentarios: 'comments_count',
    peso_kg: 'waste_kg',
    tipo_residuo: 'waste_type',
    nome_ecoponto: 'eco_point_name',
    conquista: 'achievement',
    data_criacao: 'created_date',
    data_atualizacao: 'updated_date',
  },

  comentarios: {
    id: 'id',
    publicacao_id: 'post_id',
    email_autor: 'author_email',
    nome_autor: 'author_name',
    conteudo: 'content',
    data_criacao: 'created_date',
  },

  desafios: {
    id: 'id',
    titulo: 'title',
    descricao: 'description',
    pontos_recompensa: 'points_reward',
    ativo: 'active',
    data_criacao: 'created_date',
  },

  ecopontos: {
    id: 'id',
    nome: 'name',
    endereco: 'address',
    latitude: 'latitude',
    longitude: 'longitude',
    nivel_ocupacao: 'occupancy_level',
    ativo: 'active',
    data_criacao: 'created_date',
  },

  seguidores: {
    id: 'id',
    email_seguidor: 'follower_email',
    email_seguido: 'following_email',
    data_criacao: 'created_date',
  },

  conversas: {
    id: 'id',
    participantes: 'participants',
    nomes_participantes: 'participant_names',
    ultima_mensagem: 'last_message',
    data_ultima_mensagem: 'last_message_date',
    e_grupo: 'is_group',
    nome_grupo: 'group_name',
    data_criacao: 'created_date',
    data_atualizacao: 'updated_date',
  },

  mensagens: {
    id: 'id',
    conversa_id: 'conversation_id',
    email_remetente: 'sender_email',
    nome_remetente: 'sender_name',
    conteudo: 'content',
    data_criacao: 'created_date',
  },

  notificacoes: {
    id: 'id',
    email_usuario: 'user_email',
    tipo: 'type',
    titulo: 'title',
    mensagem: 'message',
    lida: 'read',
    de_usuario: 'from_user',
    publicacao_id: 'post_id',
    data_criacao: 'created_date',
  },

  produtos: {
    id: 'id',
    titulo: 'title',
    descricao: 'description',
    tipo_material: 'material_type',
    quantidade: 'quantity',
    unidade: 'unit',
    preco: 'price',
    localizacao: 'location',
    url_imagem: 'image_url',
    email_vendedor: 'seller_email',
    nome_vendedor: 'seller_name',
    tipo_vendedor: 'seller_type',
    avaliacao_vendedor: 'seller_rating',
    verificado: 'verified',
    alta_procura: 'high_demand',
    status: 'status',
    data_criacao: 'created_date',
    data_atualizacao: 'updated_date',
  },

  recompensas: {
    id: 'id',
    nome: 'name',
    descricao: 'description',
    custo_pontos: 'points_cost',
    disponivel: 'available',
    data_criacao: 'created_date',
  },
};

// Índice inverso: inglês -> português, montado uma vez.
const INVERSO = Object.fromEntries(
  Object.entries(MAPA).map(([tabela, cols]) => [
    tabela,
    Object.fromEntries(Object.entries(cols).map(([pt, en]) => [en, pt])),
  ])
);

// Colunas BOOLEAN: o MySQL devolve 0/1, mas o React espera true/false.
const BOOLEANOS = {
  desafios: ['ativo'],
  ecopontos: ['ativo'],
  conversas: ['e_grupo'],
  notificacoes: ['lida'],
  produtos: ['verificado', 'alta_procura'],
  recompensas: ['disponivel'],
};

// Lista de colunas com apelido em inglês, para usar no lugar de SELECT *.
// Ex.: "id AS `id`, nome_completo AS `full_name`, ..."
function selecao(tabela, prefixo = '') {
  const p = prefixo ? `${prefixo}.` : '';
  return Object.entries(MAPA[tabela])
    .map(([pt, en]) => `${p}\`${pt}\` AS \`${en}\``)
    .join(', ');
}

// Nome da coluna no banco a partir do nome usado pela API.
function coluna(tabela, campoApi) {
  return INVERSO[tabela][campoApi];
}

// Traduz um objeto vindo da API para os nomes de coluna do banco,
// descartando em silêncio campos que não existem na tabela.
function paraBanco(tabela, dados) {
  const saida = {};
  for (const [campo, valor] of Object.entries(dados)) {
    const col = INVERSO[tabela][campo];
    if (col) saida[col] = valor;
  }
  return saida;
}

// Converte os TINYINT de volta para booleano numa linha já traduzida.
function ajustarBooleanos(tabela, linha) {
  if (!linha) return linha;
  for (const colPt of BOOLEANOS[tabela] || []) {
    const campo = MAPA[tabela][colPt];
    if (campo in linha) linha[campo] = !!linha[campo];
  }
  return linha;
}

module.exports = { MAPA, selecao, coluna, paraBanco, ajustarBooleanos };
