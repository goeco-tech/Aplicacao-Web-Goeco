// QR de pareamento da lixeira: a tela da lixeira mostra um QR; o celular do usuário
// (logado) escaneia e isso liga a conta dele àquele dispositivo (uma "sessão").
//
// O QR é um token assinado e de vida curta, no formato
//   GOECO-L.<ecoponto em base64url>.<exp>.<nonce>.<assinatura>
// e a lixeira o mostra dentro de um link ("https://site/conectar#GOECO-L...."), para
// que a câmera comum do celular abra o site. O token fica depois do "#", que o
// navegador nunca envia ao servidor.
//  - HMAC-SHA256 com uma chave DERIVADA do JWT_SECRET: este token nunca é aceito
//    como login (o middleware de auth usa o JWT_SECRET puro);
//  - vale poucos segundos e a lixeira troca de QR sozinha;
//  - o nonce só serve uma vez (é único na tabela de sessões), então foto do QR
//    não abre uma segunda sessão.

const { createHmac, randomBytes, timingSafeEqual } = require('crypto');

const PREFIXO = 'GOECO-L';
const TTL_SEGUNDOS = 60;

function chave() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não configurado');
  return createHmac('sha256', process.env.JWT_SECRET).update('goeco|pareamento-lixeira').digest();
}

const assinar = (corpo) => createHmac('sha256', chave()).update(corpo).digest('base64url');

function gerar(ecopontoId, agora = Date.now()) {
  const exp = Math.floor(agora / 1000) + TTL_SEGUNDOS;
  const nonce = randomBytes(6).toString('hex');
  const corpo = `${Buffer.from(String(ecopontoId)).toString('base64url')}.${exp}.${nonce}`;
  return { token: `${PREFIXO}.${corpo}.${assinar(corpo)}`, expires_in: TTL_SEGUNDOS };
}

// Aceita o token puro ou o conteúdo inteiro do QR (o link): extrai só o token.
function extrair(bruto) {
  if (typeof bruto !== 'string' || bruto.length > 400) return null;
  const m = bruto.match(/GOECO-L\.[A-Za-z0-9._-]+/);
  return m && m[0].length <= 200 ? m[0] : null;
}

// → { ok: true, ecopontoId, nonce } | { ok: false, motivo: 'invalido' | 'expirado' }
function verificar(bruto, agora = Date.now()) {
  const token = extrair(bruto);
  if (!token) return { ok: false, motivo: 'invalido' };
  const partes = token.split('.');
  if (partes.length !== 5 || partes[0] !== PREFIXO) return { ok: false, motivo: 'invalido' };
  const [, idB64, exp, nonce, assinatura] = partes;

  const esperado = Buffer.from(assinar(`${idB64}.${exp}.${nonce}`));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido))
    return { ok: false, motivo: 'invalido' };
  if (!/^\d+$/.test(exp) || !/^[0-9a-f]{12}$/.test(nonce)) return { ok: false, motivo: 'invalido' };
  if (Number(exp) * 1000 < agora) return { ok: false, motivo: 'expirado' };
  return { ok: true, ecopontoId: Buffer.from(idB64, 'base64url').toString(), nonce };
}

module.exports = { PREFIXO, TTL_SEGUNDOS, gerar, verificar };
