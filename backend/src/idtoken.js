// Identificação assinada: prova de que a câmera identificou AQUELE item para AQUELA conta.
//
// O site manda a foto para o servidor, o Gemini identifica, e o servidor devolve junto da
// análise este token. Para cadastrar o descarte o site precisa devolvê-lo: assim o item e
// a quantidade vêm do que a câmera viu, e não do que o navegador diz (sem isso, qualquer
// usuário conectado cadastraria "TV x20" chamando a rota direto).
//  - assinado com HMAC-SHA256 de uma chave DERIVADA do JWT_SECRET (nunca vale como login);
//  - ligado ao e-mail do usuário: não dá para passar a identificação para outra conta;
//  - leva o tipo do item e a quantidade máxima contada na foto;
//  - leva o hash da foto, que vira o `codigo` único do descarte: a mesma foto não vale duas vezes;
//  - vale poucos minutos.

const { createHmac, timingSafeEqual } = require('crypto');

const PREFIXO = 'GOECO-I';
const TTL_SEGUNDOS = 300;

function chave() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não configurado');
  return createHmac('sha256', process.env.JWT_SECRET).update('goeco|identificacao').digest();
}

const assinar = (corpo) => createHmac('sha256', chave()).update(corpo).digest('base64url');

function gerar({ email, itemCode, maxQtd, hashImagem }, agora = Date.now()) {
  const corpo = Buffer.from(JSON.stringify({
    e: email, i: itemCode, m: maxQtd, h: hashImagem, x: Math.floor(agora / 1000) + TTL_SEGUNDOS,
  })).toString('base64url');
  return `${PREFIXO}.${corpo}.${assinar(corpo)}`;
}

// → { ok: true, email, itemCode, maxQtd, hashImagem } | { ok: false, motivo: 'invalido' | 'expirado' }
function verificar(token, agora = Date.now()) {
  if (typeof token !== 'string' || token.length > 600) return { ok: false, motivo: 'invalido' };
  const partes = token.split('.');
  if (partes.length !== 3 || partes[0] !== PREFIXO) return { ok: false, motivo: 'invalido' };
  const [, corpo, assinatura] = partes;

  const esperado = Buffer.from(assinar(corpo));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido))
    return { ok: false, motivo: 'invalido' };

  let p;
  try {
    p = JSON.parse(Buffer.from(corpo, 'base64url').toString());
  } catch {
    return { ok: false, motivo: 'invalido' };
  }
  if (!p || typeof p.e !== 'string' || typeof p.i !== 'string' || !Number.isInteger(p.m) || typeof p.h !== 'string' || !Number.isInteger(p.x))
    return { ok: false, motivo: 'invalido' };
  if (p.x * 1000 < agora) return { ok: false, motivo: 'expirado' };
  return { ok: true, email: p.e, itemCode: p.i, maxQtd: p.m, hashImagem: p.h };
}

module.exports = { PREFIXO, TTL_SEGUNDOS, gerar, verificar };
