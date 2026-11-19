import test from 'node:test';
import assert from 'node:assert/strict';
import {publicMylarRoute, publicMylarQuoteRoute} from '../src/public-mylar-retired.js';

async function request(route, {origin, method = 'GET'} = {}) {
  const result = {}, req = {method, headers: origin ? {origin} : {}};
  const res = {writeHead(status, headers) {Object.assign(result, {status, headers});}, end() {result.ended = true;}};
  const sendJson = (_res, status, body, headers) => Object.assign(result, {status, body, headers});
  const env = {DATA: {get() {throw Error('Aucune lecture des anciennes données autorisée.');}}};
  const url = new URL(route, 'https://tarifs.sklubs.com');
  result.handled = await publicMylarRoute(req,res,url,env,sendJson) || await publicMylarQuoteRoute(req,res,url,env,sendJson);
  return result;
}

test('Le retrait ne renvoie aucun ancien format ni prix et ne consulte pas les données historiques',async()=>{
  const grid = await request('/api/public/mylar-grid', {origin:'https://bags.sklubs.fr'});
  assert.equal(grid.status,200);assert.deepEqual(grid.body.formats,[]);assert.deepEqual(grid.body.quantities,[]);assert.deepEqual(grid.body.supplements,{});
  assert.equal(grid.body.retired,true);assert.match(grid.headers['Cache-Control'],/no-store/);
  assert.equal(grid.headers['Access-Control-Allow-Origin'],'https://bags.sklubs.fr');
  const quote = await request('/api/public/mylar-quote?type=Doypack&q=500');
  assert.equal(quote.status,410);assert.equal(quote.body.code,'MYLAR_LEGACY_RETIRED');
  for(const key of ['unitHT','totalHT','totalTTC','delivery','vat'])assert.equal(key in quote.body,false);
});

test('Les protections et les routes des autres produits sont conservées',async()=>{
  assert.equal((await request('/api/public/mylar-grid',{origin:'https://unrelated.example'})).status,403);
  assert.equal((await request('/api/public/mylar-quote',{method:'POST'})).status,405);
  assert.equal((await request('/api/public/mylar-grid',{method:'OPTIONS',origin:'https://bags.sklubs.fr'})).status,204);
  for(const route of ['/api/public/sticker-grid','/api/crm/v1/price','/api/doc/cfg_hyp','/health'])assert.equal((await request(route)).handled,false);
});
