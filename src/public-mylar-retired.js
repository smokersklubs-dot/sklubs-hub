// Retrait explicite des anciens tarifs publics Mylar, demandé par le propriétaire.
// Les formules et documents historiques restent dans l'archive privée ; aucun
// repli vers l'ancienne grille n'est autorisé pendant la validation du moteur usine.
const ORIGINS = (process.env.HUB_PUBLIC_ORIGINS || 'https://bags.sklubs.fr').split(',').map(s => s.trim()).filter(Boolean);
const MESSAGE = 'Les anciens tarifs Mylar ont été retirés. Les nouveaux tarifs usine sont en attente de validation.';

function retired(req, res, url, route, sendJson, catalog = false) {
  if (url.pathname !== route) return false;
  const origin = req.headers.origin;
  const headers = { 'Cache-Control': 'no-store, max-age=0', Vary: 'Origin', 'X-SKLUBS-Mylar-Pricing': 'legacy-retired' };
  if (origin && ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { ...headers, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '0' });
    res.end(); return true;
  }
  if (origin && !ORIGINS.includes(origin)) { sendJson(res, 403, { error: 'origine refusée' }, headers); return true; }
  if (req.method !== 'GET') { sendJson(res, 405, { error: 'méthode' }, headers); return true; }
  const status = { retired: true, code: 'MYLAR_LEGACY_RETIRED', message: MESSAGE };
  // Une liste vide permet au configurateur de présenter « sur devis » : aucun
  // prix nul, format approximatif ou palier historique ne peut être sélectionné.
  if (catalog) sendJson(res, 200, { ...status, currency: 'EUR', formats: [], quantities: [], supplements: {} }, headers);
  else sendJson(res, 410, { ...status, error: MESSAGE }, headers);
  return true;
}

export async function publicMylarRoute(req, res, url, _env, sendJson) {
  return retired(req, res, url, '/api/public/mylar-grid', sendJson, true);
}
export async function publicMylarQuoteRoute(req, res, url, _env, sendJson) {
  return retired(req, res, url, '/api/public/mylar-quote', sendJson);
}
