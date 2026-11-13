# API da lixeira

Como a lixeira (ecoponto) se conecta ao GO-ECO.

## Fluxo principal: a lixeira mostra um QR, o celular conecta e a câmera abre no site

1. **A lixeira mostra um QR Code** na tela dela. O conteúdo é um link `https://<site>/conectar#<token>`.
   O token vem de `POST /api/bin/pairing` (veja abaixo), vale 60 s e só conecta uma conta, então a lixeira
   troca de QR sozinha (a cada ~45 s e depois que alguém conecta).
2. **O usuário escaneia com o celular**, com a câmera comum ou com o botão "Escanear QR Code" da página
   *Conectar à lixeira*. Se não estiver logado, faz login e volta (o `#token` é preservado).
   O site chama `POST /api/discards/bin-connect` e **liga a conta àquele dispositivo** (uma sessão de 5 min).
3. **A lixeira percebe a conexão** consultando `GET /api/bin/session/current`. Quando `session` deixa de ser `null`,
   mostra "Conectado: <nome>".
4. **A câmera abre no próprio site**, no celular. O usuário mostra o item, o Gemini identifica (nome, marca,
   categoria, confiança, risco, materiais, como descartar, pontos, CO₂ e peso) e ele confirma.
   O descarte é cadastrado **já confirmado** na conta conectada, e os pontos entram na hora. Pode repetir para mais itens.
5. **Encerrar**: o usuário se desconecta pelo site, a lixeira chama `POST /api/bin/session/end`, ou a sessão
   expira sozinha após 5 minutos sem itens.

Regras: uma conta só tem uma sessão ativa; uma lixeira atende uma conta por vez (conectar de novo encerra a
anterior); o QR é de uso único (o `nonce` é único no banco), então foto ou print dele não abre outra sessão.

### Endpoints da lixeira (cabeçalho `X-Bin-Key`)

Cada lixeira usa uma chave (`lx_...`) gerada em **Administração → Lixeiras → Gerar chave**. Ela aparece uma única
vez; no banco fica só o hash. Gerar outra desativa a anterior. Grave a chave no dispositivo, nunca no navegador.

- `POST /api/bin/pairing` → `{ "token": "GOECO-L....", "expires_in": 60 }`. Mostre o QR com `https://<site>/conectar#<token>`.
- `GET /api/bin/session/current` → `{ "session": null }` ou
  `{ "session": { "id", "expires_at", "user": { "name", "total_points" }, "items", "points" } }`.
- `POST /api/bin/session/end` com `{ "session_id" }` → `{ "ok": true, "items", "points" }`.

### Endpoints do usuário logado (site)

- `POST /api/discards/bin-connect` com `{ "token" }` (o token ou o link inteiro do QR). `410` expirado, `409` já usado,
  `400` inválido, `404` lixeira inexistente.
- `POST /api/discards/bin-session/identify` com `{ "image": "data:image/jpeg;base64,..." }`. Só com sessão ativa (`410`
  caso contrário, sem gastar o Gemini). Não registra nada. Quando o item é aceito, a resposta traz
  `identification_token`, `quantity` e `max_quantity` (quantas unidades o Gemini contou na foto).
- `POST /api/discards/bin-session/item` com `{ "identification_token", "quantity" }` cadastra o descarte na conta
  conectada. **O item não vem do navegador**: vem da identificação assinada. Ela é da própria conta (`403` se for de
  outra), vale 5 min (`410`), não aceita quantidade acima da contada (`400`) e a mesma foto só vale uma vez (`409`).
  Sem identificação válida, nada é cadastrado (`400`).
- `GET /api/discards/bin-session` acompanha a sessão e os itens; `POST /api/discards/bin-session/end` desconecta.

`item_code`: `pilha`, `carregador`, `celular`, `tablet`, `notebook`, `desktop`, `monitor`, `tv`, `impressora`, `console`.

> **Fase de teste:** o simulador está aberto a qualquer conta logada, e qualquer uma vê o nome e os pontos de quem
> conectou e pode encerrar a sessão. **Antes de usar com usuários de verdade**, defina `LIXEIRA_SIMULADOR_RESTRITO=1`
> nas variáveis de ambiente da Vercel: aí quem não é admin só enxerga e encerra a própria sessão. Os endpoints que
> identificam ou cadastram item em nome de uma sessão (`/api/bin/identify`, `/api/bin/session/item`) já são só para
> a chave da lixeira ou admin.

## Alternativa: lixeira com câmera própria

Se o dispositivo tiver câmera, ele pode identificar e cadastrar sozinho, depois da conexão do passo 2:

- `POST /api/bin/identify` com `{ "image": "data:image/jpeg;base64,..." }` (mesma análise do site; não registra nada).
- `POST /api/bin/session/item` com `{ "session_id", "item_code", "quantity" }` (só em sessões do próprio ecoponto).

## Outro fluxo: o usuário registra no site e a lixeira confirma

Cada ecoponto também tem um QR fixo (baixe em **Administração → Lixeiras**) que abre `/descarte?ecoponto=<id>`.
O usuário registra o item (fica pendente) e a lixeira confirma com `POST /api/bin/recognize`
(`{ "item_code", "quantity" }`, cabeçalho `X-Bin-Key`): `200` reconhecido (`confirmed: true` ao completar a
quantidade), `404` sem descarte pendente do item nesta lixeira (janela de 30 min), `400`/`401` inválidos.
O item reconhecido precisa ser igual ao declarado. Descartes não confirmados podem ser confirmados por um admin
em **Confirmar descartes**.

## Testar sem o hardware

Com **qualquer conta**, abra **Simulador da lixeira** (`/lixeira`) no menu do avatar: ela mostra o QR e acompanha a conta
conectada. No celular, outra conta escaneia o QR e usa a câmera do site (ou use "Conectar em outra aba (teste)" para
testar só com um computador). Também dá para simular a lixeira com chave:

```
node backend/scripts/simular-lixeira.js <chave> celular 1 https://seu-site.vercel.app
```
