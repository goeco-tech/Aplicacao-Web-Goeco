// Função serverless da Vercel: todas as rotas /api/* caem aqui (ver vercel.json).
// O package.json da raiz é "type": "module"; o backend é CommonJS (tem o próprio
// backend/package.json), então a entrada é ESM e carrega o app via import.
import app from '../backend/server.js';

export default app;
