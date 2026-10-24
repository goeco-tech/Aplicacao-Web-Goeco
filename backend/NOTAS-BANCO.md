# GO-ECO — Notas do banco de dados

Registro das decisões e armadilhas encontradas ao montar o backend.
Serve para quem for mexer nisso depois (inclusive uma sessão futura de IA,
que não terá acesso ao histórico desta conversa).

## Estado atual

- **Banco:** PostgreSQL no Supabase (o backend começou em MySQL; veja o fim deste arquivo)
- **Script:** `backend/goeco_postgres.sql` — cria tudo do zero e popula dados de exemplo
  (`node backend/scripts/aplicar-schema.js`; **apaga os dados**)
- **Migrações:** `backend/migracoes/*.sql` rodam sozinhas na primeira consulta de cada
  partida a frio (`db.preparar()`). Não há tabela de controle: toda migração precisa ser
  idempotente e rodar também num Postgres comum, sem os papéis do Supabase
- **Backend:** Express + pg em `backend/`, porta 3001; na Vercel roda por `api/index.js`
- **Frontend:** Vite na 5173, faz proxy de `/api/*` para a 3001
- **Login demo:** `demo@goeco.com` / `123456` (também `ana.silva@` e `bruno.costa@`, mesma senha)
- **Admin:** não há admin automático. Para promover alguém:
  `node backend/scripts/promover-admin.js email@exemplo.com` (com `DATABASE_URL` definida)

`backend/goeco_database.sql` é o script da versão MySQL e o backend não o usa mais.

## A regra que rege o schema

As tabelas e colunas estão em **português**; as telas React trabalham em
**inglês**. Quem faz a ponte é `backend/src/mapeamento.js` — o único arquivo
que conhece os dois vocabulários.

Por isso a tabela se chama `usuarios` e a API se chama `users` (entidade `User`
no frontend): não é um nome desatualizado, é a tradução. O mesmo vale para
`publicacoes` ↔ `posts`, `conversas` ↔ `conversations` e as demais.

Isso é necessário porque `src/api/localClient.js` é **pass-through**:
`Entity.create(data)` manda o objeto do React direto para a API, sem renomear
nada. Então toda consulta sai do banco com apelido em inglês (`db.buscar`) e
toda escrita é traduzida antes do SQL (`db.insert`, `db.atualizar`).

**Ao renomear uma coluna, mude em dois lugares: `goeco_postgres.sql` (mais uma
migração em `migracoes/`, para o banco que já existe) e `mapeamento.js`.**
Esquecer o segundo faz o campo chegar `undefined` na tela, sem erro nenhum
no backend.

Nunca escreva `SELECT *` nas rotas — devolveria os nomes em português e a tela
quebraria. Use `db.buscar(tabela, ...)`.

Antes de mexer numa coluna, confira o que o frontend grava e lê:

| Entidade | Onde olhar |
|---|---|
| Post | `src/components/community/CreatePost.jsx` e `PostCard.jsx` |
| Product | `src/components/marketplace/CreateProductModal.jsx` e `ProductCard.jsx` |
| EcoPoint | `src/pages/MapPage.jsx` |
| Challenge / RewardItem | `src/pages/Gamification.jsx` |
| Notification | `src/pages/Notifications.jsx`, `FollowButton.jsx`, `PostCard.jsx` |
| Conversation / Message | `src/pages/Messages.jsx` e `ProductDetail.jsx` |

Uma versão anterior deste schema errava os nomes em 7 das 11 tabelas — o mapa
não carregava (`lat`/`lng` em vez de `latitude`/`longitude`), o chat aparecia sem
nome (faltava `participant_names`) e o marketplace perdia metade dos campos.
Foi o tipo de erro que só aparece rodando a tela, não testando a API isolada.

## Histórico: armadilhas da versão MySQL

O que segue vale para `goeco_database.sql` e o backend MySQL antigo. Algumas
decisões continuam no código atual (ids gerados na aplicação, seeds com id fixo).

**Palavras reservadas.** `read` e `condition` não podem ser nomes de coluna no
MySQL. Com o banco em português isso deixou de ser problema (`lida`, e o campo
`condition` nem existe mais), mas vale lembrar se algum dia alguém traduzir de
volta ou criar coluna nova.

**Não existe RETURNING.** `db.insert()` em `src/db.js` gera o UUID na aplicação
(`crypto.randomUUID`), insere e relê a linha pelo id. Por isso todo id é
`CHAR(36)` e nenhuma tabela usa AUTO_INCREMENT.

**DECIMAL volta como string.** O mysql2 devolve `DECIMAL` como texto por padrão,
o que quebra `.toFixed()` em preço, peso e quantidade. Resolvido com
`decimalNumbers: true` no pool. Se sumir, as telas de produto e impacto quebram.

**TINYINT não é booleano.** `BOOLEAN` no MySQL é `TINYINT(1)`, e o driver devolve
`0`/`1`. A lista `BOOLEANOS` em `mapeamento.js` diz quais colunas converter; ao
criar coluna booleana nova, acrescente-a lá.

**Arrays viraram JSON.** `curtidas`, `participantes` e `nomes_participantes` são
colunas `JSON`. Grave com `JSON.stringify()`; na leitura o mysql2 já devolve
array pronto. Filtro por participante usa
`JSON_CONTAINS(participantes, JSON_QUOTE(?))`.

**Seeds precisam de id fixo.** `INSERT IGNORE` com `UUID()` nunca colide, então
reexecutar o script duplicava todos os dados de exemplo (virava 10 desafios em
vez de 5). Os ids dos seeds são literais fixos justamente por isso.

**`CREATE TABLE IF NOT EXISTS` esconde schema velho.** Se o banco já existe com
a estrutura antiga, o script roda "com sucesso" e não muda nada — e o app quebra
de forma misteriosa. Por isso o script começa com `DROP DATABASE`. Se algum dia
houver dados reais, comente essa linha e escreva um ALTER TABLE.

**MariaDB não serve para testar.** Uma rodada de testes foi feita em MariaDB e
passou, escondendo problemas que só aparecem no MySQL 8 (tipo JSON nativo,
tratamento de DECIMAL, índices DESC). Teste sempre em MySQL 8.

## Como subir o ambiente

```bash
# 1. Backend
cd backend
cp .env.example .env        # DATABASE_URL do Supabase (pooler, porta 6543) e JWT_SECRET
npm install
npm run dev                 # http://localhost:3001/api/health

# Banco novo ou vazio? Aplique o schema uma vez (APAGA os dados):
#   node scripts/aplicar-schema.js

# 2. Frontend (outro terminal)
npm install
npm run dev                 # http://localhost:5173
```

## Rotas

`/api/auth` (login, register, me) · `users` · `posts` · `comments` · `follows` ·
`conversations` · `messages` · `notifications` · `products` · `challenges` ·
`ecopoints` · `rewards` · `llm` (assistente Gemini) · `admin` (só papel admin)

`comments` e `messages` são rotas de topo, não aninhadas em posts/conversations —
é assim que o `localClient` as chama.
