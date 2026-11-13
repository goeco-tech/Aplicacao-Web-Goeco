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

## Fluxo B: a lixeira identifica primeiro e lê o QR do usuário depois

1. A câmera da lixeira tira uma foto do objeto: `POST /api/bin/identify` com `{ "image": "data:image/jpeg;base64,..." }`
   (cabeçalho `X-Bin-Key`). O Gemini identifica o objeto e a resposta traz todas as informações
   (nome, marca, categoria, confiança, risco, materiais, como descartar) mais pontos, CO₂ e peso do catálogo.
   Não registra nada.
2. O usuário confirma o objeto na tela da lixeira.
3. A câmera lê o **QR pessoal** do usuário (página "QR Code" do site). Ele é assinado, vale 90 s e só serve uma vez.
4. `POST /api/bin/checkin` com `{ "qr": "GOECO-U....", "item_code": "celular", "quantity": 1 }` registra o
   descarte **já confirmado** e soma os pontos. Erros: `400` QR inválido, `410` QR expirado, `409` QR já usado.

Para testar com a webcam do computador, entre como admin e abra **Simulador da lixeira** (`/lixeira`).
No simulador o ecoponto é escolhido na tela e a autenticação é o login de admin, em vez da chave.

## Testar sem o hardware

```
node backend/scripts/simular-lixeira.js <chave> celular 1 https://seu-site.vercel.app
```
