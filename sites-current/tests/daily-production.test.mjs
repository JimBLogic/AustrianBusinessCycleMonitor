import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyDecision } from '../scripts/production-daily.mjs';

test('a delayed October cron catches up instead of silently skipping after 05:00', () => {
  assert.equal(dailyDecision({requestedAt:'2026-10-10T06:40:58Z'}, new Date('2026-10-11T09:09:19Z')), 'refresh');
});
test('an existing post-05:00 edition is verified without a duplicate refresh', () => {
  assert.equal(dailyDecision({requestedAt:'2026-10-11T03:01:00Z'}, new Date('2026-10-11T09:09:19Z')), 'verify');
});
test('pre-05:00 observations and missing, corrupt or future timestamps require recovery', () => {
  const now = new Date('2026-10-11T09:09:19Z');
  for (const snapshot of [null, {}, {requestedAt:'broken'}, {requestedAt:null}, {requestedAt:'2026-10-11T02:59:59Z'}, {requestedAt:'2026-10-12T03:00:00Z'}]) {
    assert.equal(dailyDecision(snapshot, now), 'refresh');
  }
});
test('winter and summer UTC slots preserve the Madrid 05:00 boundary', () => {
  assert.equal(dailyDecision(null, new Date('2026-10-11T02:59:59Z')), 'before-daily-window');
  assert.equal(dailyDecision(null, new Date('2026-10-11T03:00:00Z')), 'refresh');
  assert.equal(dailyDecision(null, new Date('2026-12-11T03:00:00Z')), 'before-daily-window');
  assert.equal(dailyDecision(null, new Date('2026-12-11T04:00:00Z')), 'refresh');
});
test('a previous Madrid date is not mistaken for the current edition', () => {
  assert.equal(dailyDecision({requestedAt:'2026-10-10T14:59:59Z'}, new Date('2026-10-11T03:00:00Z')), 'refresh');
});

test('a rolled-over invalid calendar cannot masquerade as a current daily edition',()=>{
 assert.equal(dailyDecision({requestedAt:'2026-02-30T04:00:00Z'},new Date('2026-03-02T06:00:00Z')),'refresh');
});

import { runDailyProduction } from '../scripts/production-daily.mjs';

test('a non-GitHub runner makes no network or writer call before Madrid 05:00', async()=>{
 let reads=0,writes=0;
 const result=await runDailyProduction({archiveOnly:false,clock:()=>new Date('2026-12-11T03:59:59Z'),fetchSnapshot:async()=>{reads++;return null},verify:async()=>{writes++},log:()=>{}});
 assert.equal(result.dailyDecision,'before-daily-window');assert.equal(reads,0);assert.equal(writes,0);
});
test('a non-GitHub runner verifies a current edition without asking for another refresh',async()=>{
 const calls=[];
 const result=await runDailyProduction({archiveOnly:false,clock:()=>new Date('2026-11-06T05:00:00Z'),fetchSnapshot:async()=>({requestedAt:'2026-11-06T04:01:00Z'}),verify:async refresh=>calls.push(refresh),log:()=>{}});
 assert.equal(result.dailyDecision,'verify');assert.deepEqual(calls,[false]);
});
test('a non-GitHub runner recovers a missing or unreadable edition exactly once',async()=>{
 for(const broken of [false,true]){
 const calls=[];let reads=0;
 const result=await runDailyProduction({archiveOnly:false,clock:()=>new Date('2026-11-06T05:00:00Z'),fetchSnapshot:async()=>{reads++;if(broken)throw Error('network');return {requestedAt:'2026-11-04T05:00:00Z'}},verify:async refresh=>calls.push(refresh),log:()=>{}});
 assert.equal(result.dailyDecision,'refresh');assert.equal(reads,1);assert.deepEqual(calls,[true]);
 }
});

test('public archive runner never requests collection, including after daily window',async()=>{
 const calls=[];
 const result=await runDailyProduction({clock:()=>new Date('2026-12-28T07:00:00Z'),fetchSnapshot:async()=>{throw Error('must not fetch for scheduling')},verify:async refresh=>calls.push(refresh),log:()=>{}});
 assert.equal(result.dailyDecision,'archive-read-only');assert.deepEqual(calls,[false]);
 assert.equal(dailyDecision({archive:true,requestedAt:'2026-12-04T07:58:52Z'},new Date('2026-12-28T10:00:00Z')),'archive-read-only');
});
