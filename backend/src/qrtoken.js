// QR pessoal do usuário para a lixeira: um token curto, assinado e de vida curta.
//
// Antes o QR era só base64 do e-mail e do id (qualquer um forjava, e a imagem era
// gerada num site externo). Agora é "GOECO-U.<id>.<exp>.<nonce>.<assinatura>":
//  - HMAC-SHA256 com uma chave DERIVADA do JWT_SECRET, então este token nunca é
//    aceito como login (o middleware de auth usa o JWT_SECRET puro);
//  - vale poucos segundos (TTL), e o nonce só serve uma vez (vira o `codigo` único
//    do descarte), então foto do QR não permite repetir o descarte.

const { createHmac, randomBytes, timingSafeEqual } = require('crypto');

const PREFIXO = 'GOECO-U';
const TTL_SEGUNDOS = 90;

function chave() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não configurado');
  return createHmac('sha256', process.env.JWT_SECRET).update('goeco|qr-checkin').digest();
}

const assinar = (corpo) => createHmac('sha256', chave()).update(corpo).digest('base64url');

function gerar(userId, agora = Date.now()) {
  const exp = Math.floor(agora / 1000) + TTL_SEGUNDOS;
  const nonce = randomBytes(6).toString('hex');
  const corpo = `${userId}.${exp}.${nonce}`;
  return { token: `${PREFIXO}.${corpo}.${assinar(corpo)}`, expires_in: TTL_SEGUNDOS };
}

// → { ok: true, userId, nonce } | { ok: false, motivo: 'invalido' | 'expirado' }
function verificar(token, agora = Date.now()) {
  if (typeof token !== 'string' || token.length > 200) return { ok: false, motivo: 'invalido' };
  const partes = token.trim().split('.');
  if (partes.length !== 5 || partes[0] !== PREFIXO) return { ok: false, motivo: 'invalido' };
  const [, userId, exp, nonce, assinatura] = partes;

  const esperado = Buffer.from(assinar(`${userId}.${exp}.${nonce}`));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido))
    return { ok: false, motivo: 'invalido' };
  if (!/^\d+$/.test(exp) || !/^[0-9a-f]{12}$/.test(nonce)) return { ok: false, motivo: 'invalido' };
  if (Number(exp) * 1000 < agora) return { ok: false, motivo: 'expirado' };
  return { ok: true, userId, nonce };
}

module.exports = { PREFIXO, TTL_SEGUNDOS, gerar, verificar };
