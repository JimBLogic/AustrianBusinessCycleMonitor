import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { zipSync, strToU8 } from 'fflate';
import { SOURCE_POLICY_VERSION } from '../lib/snapshot-policy.mjs';

async function runtime(onUpstream, mode = 'valid') {
  const root=new URL('../dist/server/',import.meta.url);
  const paths=(await readdir(root,{recursive:true})).filter(p=>p.endsWith('.js')&&p!=='index.js');
  const modules=await Promise.all(['index.js',...paths].map(async path=>({type:'ESModule',path:fileURLToPath(new URL(path,root)),contents:await readFile(new URL(path,root),'utf8')})));
  let db;
  const mf=new Miniflare(convertV4MiniflareOptions({name:'abcm-refresh-race',modules,compatibilityDate:'2026-08-08',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],serviceBindings:{ASSETS:async()=>new Response('Not found',{status:404})},outboundService:async request=>{
    const url = new URL(request.url);
    if (mode.startsWith('vix-') && ['cdn-api.cboe.com','cdn.cboe.com'].includes(url.hostname) && url.pathname.endsWith('/VIX_History.csv')) {
      const rows=Array.from({length:7},(_,i)=>{
        const date=new Date(Date.now()-(7-i)*86400000).toISOString().slice(0,10);
        const [year,month,day]=date.split('-');
        return `${month}/${day}/${year},${mode==='vix-matched'?17.5:30}`;
      });
      return new Response(`DATE,CLOSE\n${rows.join('\n')}`,{headers:{'content-type':'text/csv'}});
    }
    if(new URL(request.url).hostname==='fred.stlouisfed.org') {
      await onUpstream(db);
      if (mode.startsWith('vix-')) {
        const rows=Array.from({length:6},(_,i)=>`${new Date(Date.now()-(7-i)*86400000).toISOString().slice(0,10)},25000,17.5`);
        return new Response(`observation_date,M2SL,VIXCLS\n${rows.join('\n')}`,{headers:{'content-type':'text/csv'}});
      }
      if (mode === 'valid') return new Response(`observation_date,M2SL\n${new Date().toISOString().slice(0,10)},25000`,{headers:{'content-type':'text/csv'}});
      if (mode === 'zip') {
        const now = new Date();
        const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-1, 1)).toISOString().slice(0,10);
        const quarter = new Date(Date.UTC(now.getUTCFullYear(), Math.floor(now.getUTCMonth()/3)*3-3, 1)).toISOString().slice(0,10);
        const day = new Date(Date.now()-86400000).toISOString().slice(0,10);
        return new Response(zipSync({
          'README.txt': strToU8('Synthetic isolated mixed-frequency FRED fixture'),
          'daily.csv': strToU8(`observation_date,DTWEXBGS\n${day},121.32`),
          'monthly.csv': strToU8(`observation_date,INDPRO,TCU,CFSBCACTIVITYMFG\n${month},103.9506,76.8504,45.45`),
          'quarterly.csv': strToU8(`observation_date,A191RL1Q225SBEA\n${quarter},2.2`),
        }), {headers:{'content-type':'application/zip'}});
      }
      if (mode === 'monthly') {
        const now=new Date(),start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString().slice(0,10);
        return new Response(`observation_date,FEDFUNDS,INDPRO,TCU\n${start},3.75,103.9506,76.8504`,{headers:{'content-type':'text/csv'}});
      }
    }
    return new Response('Isolated provider outage fixture',{status:503});
  }}));
  db=await mf.getD1Database('DB');
  const schema=await readFile(new URL('../migrations/selfhost/0001_macro_snapshots.sql',import.meta.url),'utf8') + await readFile(new URL('../migrations/selfhost/0002_macro_refresh_evidence.sql',import.meta.url),'utf8');
  for(const sql of schema.split(';').filter(s=>s.trim())) await db.prepare(sql).run();
  return {mf,db};
}

async function insert(db,id,requestedAt,value) {
  const metrics={series:{m2:[{date:requestedAt.slice(0,10),value}]},bitcoin:{price:80000,priceObservedAt:requestedAt,priceConsensus:'confirmed',priceSources:['coinbase','kraken']},freshness:[]};
  await db.prepare('INSERT INTO macro_snapshots (id,requested_at,refresh_mode,regime,scores_json,metrics_json,provenance_json,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(id,requestedAt,'daily-edition','mixed-transition','{}',JSON.stringify(metrics),JSON.stringify({sourcePolicyVersion:SOURCE_POLICY_VERSION}),requestedAt).run();
}

test('a generation raced by another durable writer returns that actual edition, not discarded values',async()=>{
  let concurrentAt,concurrentWrite;
  const {mf,db}=await runtime(async db=>{
    // A timed-out first provider call may be followed by another while its
    // D1 insertion is still pending. Every valid response must await the same
    // durable commit, rather than treating an insertion attempt as completed.
    concurrentWrite ??= (async () => {
      concurrentAt=new Date().toISOString();
      await insert(db,'concurrent',concurrentAt,24000);
    })();
    await concurrentWrite;
  });
  try {
    await insert(db,'previous',new Date(Date.now()-86400000).toISOString(),23000);
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,200,await response.clone().text());
    const data=await response.json();
    assert.equal(data.requestedAt,concurrentAt,'discarded generation must not claim a new persisted timestamp');
    assert.equal(data.latest.m2.value,24000,'return the saved value, neither the old 23000 nor generated 25000');
    const health=await(await mf.dispatchFetch('http://localhost/api/health')).json();
    assert.equal(health.data.snapshot_at,data.requestedAt);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,2,'atomic guard prevents a duplicate edition');
  } finally {await mf.dispose();}
});

test('a validated FRED monthly delivery is not displaced by a retained DBnomics month-end label for the same period',async()=>{
  const {mf,db}=await runtime(async()=>{},'monthly');
  try {
    const now=new Date(),start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)).toISOString().slice(0,10);
    const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),0)).toISOString().slice(0,10);
    const previousAt=new Date(Date.now()-86400000).toISOString();
    await insert(db,'previous',previousAt,23000);
    const keys=['fedFunds','industrialProduction','capacityUtilization'];
    const metrics={series:Object.fromEntries(keys.map(key=>[key,[{date:end,value:1}]])),freshness:keys.map(key=>({key,source:'dbnomics',status:'last-known-good'}))};
    await db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').bind(JSON.stringify(metrics),'previous').run();
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,200,await response.clone().text());
    const data=await response.json();
    for (const key of keys) {
      assert.equal(data.latest[key].date,start,'preserve the newly downloaded original FRED label');
      assert.notEqual(data.latest[key].value,1,'retain the actual newly validated value, not the old fixture');
      assert.equal(data.freshness.find(row=>row.key===key).source,'csv');
      assert.equal(data.freshness.find(row=>row.key===key).status,'live');
      assert.equal(data.health.indicators.find(row=>row.indicator===key).freshness.state,'FRESH');
    }
    const saved=await(await mf.dispatchFetch('http://localhost/api/data')).json();
    assert.equal(saved.latest.fedFunds.date,start);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,2);
  } finally {await mf.dispose();}
});

test('a rejected durable write returns HTTP 503 and retains the previous real snapshot',async()=>{
  const {mf,db}=await runtime(async()=>{});
  try {
    const previousAt=new Date(Date.now()-86400000).toISOString();
    await insert(db,'previous',previousAt,23000);
    await db.prepare("CREATE TRIGGER fixture_write_failure BEFORE INSERT ON macro_snapshots BEGIN SELECT RAISE(ABORT,'isolated write failure'); END").run();
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,503);
    assert.equal(response.headers.get('cache-control'),'no-store');
    const rejected=await response.json();
    assert.equal(rejected.provenance.persistence,'failed');
    assert.equal(rejected.errorCode,'persistence_failed');
    assert.equal(response.headers.get('X-ABCM-Request-Id'),rejected.requestId);
    assert.match(rejected.error,/could not be persisted/);
    const retained=await(await mf.dispatchFetch('http://localhost/api/data')).json();
    assert.equal(retained.requestedAt,previousAt);
    assert.equal(retained.latest.m2.value,23000);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,1);
  } finally {await mf.dispose();}
});

test('a full provider outage cannot persist retained observations with a new edition timestamp',async()=>{
  const {mf,db}=await runtime(async()=>{},'outage');
  try {
    const previousAt=new Date(Date.now()-86400000).toISOString();
    await insert(db,'previous',previousAt,23000);
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,503);
    const failure=await response.json();
    assert.equal(failure.errorCode,'provider_unavailable');
    assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,1);
    const retained=await(await mf.dispatchFetch('http://localhost/api/data')).json();
    assert.equal(retained.requestedAt,previousAt);
    assert.equal(retained.latest.m2.value,23000);
    assert.equal(retained.bitcoin.priceObservedAt,previousAt);
  } finally {await mf.dispose();}
});

test('an unexpected D1 trigger write count cannot be acknowledged as a verified edition',async()=>{
  const {mf,db}=await runtime(async()=>{});
  try {
    const previousAt=new Date(Date.now()-86400000).toISOString();
    await insert(db,'previous',previousAt,23000);
    await db.prepare("CREATE TRIGGER fixture_rewrite AFTER INSERT ON macro_snapshots BEGIN UPDATE macro_snapshots SET provenance_json='{}' WHERE id=NEW.id; END").run();
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,503);
    assert.equal((await response.json()).errorCode,'persistence_unconfirmed');
    const retained=await(await mf.dispatchFetch('http://localhost/api/data')).json();
    assert.equal(retained.requestedAt,previousAt,'unconfirmed edition must not hide the previous verified snapshot');
  } finally {await mf.dispose();}
});

test('quarterly period freshness survives D1 recovery and matches API/UI source status without rewriting dates',async()=>{
  const {mf,db}=await runtime(async()=>{},'outage');
  try {
    const now=new Date(), at=now.toISOString();
    const year=now.getUTCFullYear(), quarter=Math.floor(now.getUTCMonth()/3);
    const start=new Date(Date.UTC(year,quarter*3-3,1)).toISOString().slice(0,10);
    const end=new Date(Date.UTC(year,quarter*3,0)).toISOString().slice(0,10);
    await insert(db,'quarterly',at,23000);
    const metrics={series:{federalDebt:[{date:start,value:40000000}],debtToGdp:[{date:start,value:120}],realGdpGrowth:[{date:start,value:2}]},freshness:['federalDebt','debtToGdp','realGdpGrowth'].map(key=>({key,source:'csv',status:'live'}))};
    await db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').bind(JSON.stringify(metrics),'quarterly').run();
    const response=await mf.dispatchFetch('http://localhost/api/data');
    const data=await response.json();
    const health=await(await mf.dispatchFetch('http://localhost/api/health')).json();
    for (const key of ['federalDebt','debtToGdp','realGdpGrowth']) {
      const row=data.health.indicators.find(row=>row.indicator===key);
      assert.equal(data.series[key][0].date,start);
      assert.equal(data.latest[key].date,start);
      assert.equal(row.reference_period_end,end);
      assert.equal(row.freshness.state,'FRESH');
      assert.equal(data.freshness.find(row=>row.key===key).status,'live');
      assert.deepEqual(health.data.indicators.find(row=>row.indicator===key),row);
    }
    assert.equal(data.derived.scores.composite??null,null,'three fresh series alone cannot manufacture a model score');
  } finally {await mf.dispose();}
});


test('actual Worker ingests mixed-frequency FRED ZIP and persists all five previously retained series', async () => {
  const {mf,db}=await runtime(async()=>{},'zip');
  try {
    const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
    assert.equal(response.status,200,await response.clone().text());
    const data=await response.json();
    for (const [key,value] of Object.entries({dollar:121.32,industrialProduction:103.9506,capacityUtilization:76.8504,manufacturingSurvey:45.45,realGdpGrowth:2.2})) {
      assert.equal(data.latest[key].value,value,key);
      const row=data.health.indicators.find(x=>x.indicator===key);
      assert.equal(row.source,'csv',key);
      assert.equal(row.status,'HEALTHY',key);
    }
    const saved=await(await mf.dispatchFetch('http://localhost/api/data')).json();
    assert.equal(saved.requestedAt,data.requestedAt);
    assert.equal(saved.latest.industrialProduction.value,103.9506);
    assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,1);
  } finally {await mf.dispose();}
});


test('actual Worker revalidates a selected newer Cboe backup only when its live comparison matches', async () => {
  for (const mode of ['vix-matched','vix-divergent']) {
    const {mf,db}=await runtime(async()=>{},mode);
    try {
      const previousAt=new Date(Date.now()-86400000).toISOString();
      await insert(db,'previous',previousAt,23000);
      const date=new Date(Date.now()-86400000).toISOString().slice(0,10);
      const metrics={series:{vix:[{date,value:17.5}]},freshness:[{key:'vix',source:'cboe',status:'live'}]};
      await db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').bind(JSON.stringify(metrics),'previous').run();
      const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
      assert.equal(response.status,200,await response.clone().text());
      const data=await response.json();
      assert.equal(data.latest.vix.date,date);
      assert.equal(data.latest.vix.value,17.5,'never adopt divergent backup');
      const row=data.health.indicators.find(x=>x.indicator==='vix');
      assert.equal(row.source,'cboe');
      assert.equal(row.freshness.state,mode==='vix-matched'?'FRESH':'STALE');
      assert.equal(row.status,mode==='vix-matched'?'DEGRADED':'STALE','working backup stays disclosed as backup');
    } finally {await mf.dispose();}
  }
});

test('daily mode verifies an existing edition without provider calls after manual cooldown',async()=>{
 let calls=0;const {mf,db}=await runtime(async()=>{calls++;});
 try {
  const first=await(await mf.dispatchFetch('http://localhost/api/data',{method:'POST',headers:{'X-ABCM-Update-Mode':'daily'}})).json();
  assert.equal(first.refreshResult,'published');const count=calls;
  await db.prepare("UPDATE macro_refresh_control SET next_allowed_at='2000-01-01T00:00:00Z'").run();
  const second=await(await mf.dispatchFetch('http://localhost/api/data',{method:'POST',headers:{'X-ABCM-Update-Mode':'daily'}})).json();
  assert.equal(second.requestedAt,first.requestedAt);assert.equal(calls,count);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,1);
  const evidence=(await(await mf.dispatchFetch('http://localhost/api/health')).json()).updateEvidence;
  assert.equal(evidence.active,false);assert.equal(evidence.lastAttempt.outcome,'published');
  assert.equal(evidence.lastAttempt.snapshot_at,first.requestedAt);
 }finally{await mf.dispose();}
});

test('a valid check without changes records unchanged and retains the original edition date',async()=>{
 const {mf,db}=await runtime(async()=>{});
 try {
  const initial=await(await mf.dispatchFetch('http://localhost/api/data',{method:'POST'})).json();
  assert.equal(initial.refreshResult,'published');
  const original=new Date(Date.now()-20*60000).toISOString();
  await db.prepare('UPDATE macro_snapshots SET requested_at=?').bind(original).run();
  await db.prepare("UPDATE macro_refresh_control SET next_allowed_at='2000-01-01T00:00:00Z'").run();
  const response=await mf.dispatchFetch('http://localhost/api/data',{method:'POST'});
  const next=await response.json();assert.equal(response.status,200,JSON.stringify(next));
  assert.equal(next.refreshResult,'unchanged');assert.equal(next.requestedAt,original);
  assert.equal(next.updateEvidence.lastAttempt.outcome,'unchanged');
  assert.equal((await db.prepare('SELECT count(*) AS n FROM macro_snapshots').first()).n,1);
  const readback=await(await mf.dispatchFetch('http://localhost/api/health')).json();
  assert.equal(readback.data.snapshot_at,original);assert.ok(readback.updateEvidence.lastValidProviderQueryAt>original);
 }finally{await mf.dispose();}
});
