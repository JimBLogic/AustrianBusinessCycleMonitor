import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {editionContent} from '../lib/edition-content.mjs';
import {madridDisplay} from '../lib/madrid-display.mjs';

const source=await readFile(new URL('../db/refresh.ts',import.meta.url),'utf8');
const runtime='data:text/javascript;base64,'+Buffer.from('export function getBindings(){return {db:globalThis.__refreshTestDB};} export async function ensureDatabase(){}').toString('base64');
const code=ts.transpileModule(source.replace('"./runtime"',JSON.stringify(runtime)).replace('"../lib/daily-refresh.mjs"',JSON.stringify(new URL('../lib/daily-refresh.mjs',import.meta.url).href)),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {claimRefresh,finishRefresh,readRefreshEvidence,completedDaily}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('real D1 lease serializes independent claimers, enforces cooldown, and recovers a crashed owner',async()=>{
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',d1Databases:['DB'],compatibilityDate:'2026-08-08'}));
 try {
  const db=await mf.getD1Database('DB');globalThis.__refreshTestDB=db;
  const sql=await readFile(new URL('../migrations/selfhost/0002_macro_refresh_evidence.sql',import.meta.url),'utf8');
  for(const q of sql.split(';').filter(x=>x.trim()))await db.prepare(q).run();
  const claims=await Promise.all(Array.from({length:6},()=>claimRefresh('daily')));
  const owner=claims.find(Boolean);assert.equal(claims.filter(Boolean).length,1);
  assert.equal((await readRefreshEvidence()).active,true);
  await db.prepare("UPDATE macro_refresh_control SET expires_at='2000-01-01T00:00:00Z'").run();
  await db.prepare("UPDATE macro_refresh_attempts SET started_at='2000-01-01T00:00:00Z' WHERE id=?").bind(owner).run();
  const successor=await claimRefresh('daily');assert.ok(successor);
  await assert.rejects(finishRefresh(owner,'published',new Date().toISOString(),null,null),/persistence_unconfirmed/);
  assert.equal((await readRefreshEvidence()).active,true,'stale owner cannot release successor');
  assert.equal((await db.prepare('SELECT outcome FROM macro_refresh_attempts WHERE id=?').bind(owner).first()).outcome,'expired');
  const at=new Date().toISOString();
  await finishRefresh(successor,'unchanged','2026-11-09T11:00:00Z',at,null);
  const evidence=await readRefreshEvidence();assert.equal(evidence.active,false);
  assert.equal(evidence.lastValidProviderQueryAt,at);assert.equal(evidence.lastAttempt.outcome,'unchanged');
  assert.ok(evidence.dailyCompletedAt);assert.equal(evidence.lastAttempt.snapshot_at,'2026-11-09T11:00:00Z');
  assert.equal(await claimRefresh('daily'),null,'successful checks obey shared cooldown without changing snapshots');
  await db.prepare("UPDATE macro_refresh_control SET next_allowed_at='2000-01-01T00:00:00Z'").run();
  const failed=await claimRefresh('daily');await finishRefresh(failed,'failed',null,null,'provider_network',60_000);
  const after=await readRefreshEvidence();assert.equal(after.lastValidProviderQueryAt,at,'failure cannot stamp a provider success');
  assert.equal(after.dailyCompletedAt,evidence.dailyCompletedAt);
 }finally{delete globalThis.__refreshTestDB;await mf.dispose();}
});

test('no-change fingerprints preserve observation dates and disclose source degradation',()=>{
 const edition={requestedAt:'2026-11-09T11:00:00Z',scores:{money:50},regime:'mixed-transition',metrics:{series:{m2:[{date:'2026-09-01',value:23000}]},freshness:[{key:'m2',status:'live',source:'csv',error:null,last_attempt:'old'}]},provenance:{sourcePolicyVersion:'test'}};
 const rechecked=structuredClone(edition);rechecked.requestedAt='2026-11-10T11:00:00Z';rechecked.metrics.freshness[0].last_attempt='new';
 assert.equal(editionContent(edition),editionContent(rechecked));
 rechecked.metrics.freshness[0].error='live providers unavailable; last verified snapshot';assert.notEqual(editionContent(edition),editionContent(rechecked));
 rechecked.metrics.series.m2[0].value=24000;assert.notEqual(editionContent(edition),editionContent(rechecked));
});

test('daily completion uses Madrid DST boundaries and never accepts a future check',()=>{
 for(const [now,boundary] of [['2026-03-29T03:01:00Z','2026-03-29T03:00:00Z'],['2026-10-25T04:01:00Z','2026-10-25T04:00:00Z']]){
  const clock=Date.parse(now);assert.equal(completedDaily({dailyCompletedAt:boundary},clock),true);
  assert.equal(completedDaily({dailyCompletedAt:new Date(clock+1).toISOString()},clock),false);
  assert.equal(completedDaily({dailyCompletedAt:new Date(Date.parse(boundary)-86400000).toISOString()},clock),false);
 }
 assert.match(madridDisplay('2026-01-10T11:00:00Z'),/12:00:00/);
 assert.match(madridDisplay('2026-07-10T10:00:00Z'),/12:00:00/);
});
