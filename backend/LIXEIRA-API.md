# API da lixeira

Como a lixeira (ecoponto) se conecta ao GO-ECO.

## Fluxo

1. Cada lixeira tem um **QR Code fixo** que abre `https://<site>/descarte?ecoponto=<id>`.
   Gere e baixe em **Administração → Lixeiras**.
2. O usuário escaneia, faz login se precisar (o site volta para o ecoponto depois do login),
   escolhe o item e a quantidade e clica em **Registrar descarte**. O descarte fica **pendente**.
3. Ele deposita o item. A lixeira reconhece e chama `POST /api/bin/recognize`.
4. O servidor casa o item com o descarte pendente daquele ecoponto, confirma, soma os pontos
   e atualiza o perfil. A tela do usuário atualiza sozinha (consulta a cada 3 s).

## Autenticação

Cada lixeira usa uma chave (`lx_...`) gerada em **Administração → Lixeiras → Gerar chave**.
Ela aparece uma única vez; no banco fica só o hash. Gerar outra desativa a anterior.
Envie no cabeçalho `X-Bin-Key`. Grave a chave no dispositivo, nunca no navegador nem no código público.

## `POST /api/bin/recognize`

```
POST /api/bin/recognize
X-Bin-Key: lx_...
Content-Type: application/json

{ "item_code": "celular", "quantity": 1 }
```

`item_code`: `pilha`, `carregador`, `celular`, `tablet`, `notebook`, `desktop`, `monitor`,
`tv`, `impressora`, `console`. `quantity` é opcional (padrão 1, máximo 20).

| Status | Significado |
| --- | --- |
| `200` | Reconhecimento registrado. `confirmed: true` quando completou a quantidade declarada e os pontos foram liberados. |
| `400` | `item_code` ou `quantity` inválidos (a resposta lista os códigos válidos). |
| `401` | Chave ausente ou inválida. |
| `404` | Nenhum descarte pendente desse item nesta lixeira. Ninguém registrou (ou já passou da janela). |

Resposta de sucesso: `{ "ok": true, "discard_id": "...", "recognized": 1, "expected": 1, "confirmed": true }`

## Regras

- Só entram descartes registrados **nos últimos 30 minutos** (`JANELA_LIXEIRA_MIN` em `src/descartes.js`).
- O item reconhecido precisa ser **igual ao declarado**; se o usuário registrou "celular" e a lixeira
  reconhece "notebook", não há confirmação e ninguém recebe pontos.
- Se houver vários descartes pendentes do mesmo item, vale o **mais antigo** (fila).
- Quantidade maior que 1: a lixeira chama a API a cada item (ou informa `quantity`); os pontos só
  entram quando o total declarado for reconhecido.
- Descartes que a lixeira não confirmou podem ser confirmados manualmente por um admin em **Confirmar descartes**.

## Fluxo B (sessão): a lixeira lê o QR primeiro e reconhece os itens depois

1. **Ler o QR.** A câmera lê o **QR pessoal** do usuário (página "QR Code" do site; assinado, vale 90 s, uso único).
   `POST /api/bin/session/start` com `{ "qr": "GOECO-U...." }` (cabeçalho `X-Bin-Key`) identifica a conta e abre uma
   **sessão** de 5 minutos. O site do usuário passa a mostrar "QR lido, você está conectado à lixeira X".
   Erros: `400` QR inválido, `410` QR expirado, `409` QR já lido.
2. **Identificar o item.** `POST /api/bin/identify` com `{ "image": "data:image/jpeg;base64,..." }`. O Gemini identifica
   o objeto e a resposta traz todas as informações (nome, marca, categoria, confiança, risco, materiais, como descartar)
   mais pontos, CO₂ e peso do catálogo. Não registra nada.
3. **Cadastrar.** O usuário confirma o objeto na tela da lixeira e ela chama `POST /api/bin/session/item` com
   `{ "session_id": "...", "item_code": "celular", "quantity": 1 }`. O descarte nasce **já confirmado** na conta
   da sessão, soma os pontos e renova o prazo da sessão. Erro `410`: sessão encerrada ou expirada, leia o QR de novo.
   Repita 2 e 3 para mais itens.
4. **Encerrar.** `POST /api/bin/session/end` com `{ "session_id": "..." }` devolve o resumo (itens e pontos).
   O usuário também pode se desconectar pelo site, e a sessão expira sozinha após 5 minutos sem itens.

Regras: uma conta só tem uma sessão ativa; uma lixeira atende uma conta por vez (abrir uma sessão nova encerra as
anteriores); uma lixeira só mexe em sessões do próprio ecoponto.

Para testar com a webcam do computador, entre como admin e abra **Simulador da lixeira** (`/lixeira`).
No simulador o ecoponto é escolhido na tela e a autenticação é o login de admin, em vez da chave.

## Testar sem o hardware

```
node backend/scripts/simular-lixeira.js <chave> celular 1 https://seu-site.vercel.app
```
