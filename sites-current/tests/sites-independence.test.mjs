import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {EXECUTION_POLICY} from '../lib/execution-policy.mjs';

test('recorded execution architecture separates data generation from the optional mirror',()=>{
 assert.equal(EXECUTION_POLICY.githubRequired,false);
 assert.equal(EXECUTION_POLICY.compute,'Sites Worker');assert.equal(EXECUTION_POLICY.storage,'Sites D1');
 assert.equal(EXECUTION_POLICY.dailySchedule.timezone,'Europe/Madrid');
 assert.equal(EXECUTION_POLICY.dailySchedule.primary,'05:00');assert.equal(EXECUTION_POLICY.dailySchedule.verificationAndRecovery,'06:00');
 assert.equal(EXECUTION_POLICY.dailySchedule.declarationOnly,true);
});
test('production providers and the daily runner do not require a GitHub transport or event',async()=>{
 const network=await readFile(new URL('../lib/network-policy.ts',import.meta.url),'utf8');
 assert.doesNotMatch(network,/githubusercontent|api\.github|jsdelivr/);
 const runner=await readFile(new URL('../scripts/production-daily.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(runner,/GITHUB_EVENT_NAME|GITHUB_TOKEN|workflow_dispatch|raw\.githubusercontent/);
 const workflow=await readFile(new URL('../.github/workflows/production-data.yml',import.meta.url),'utf8');
 assert.doesNotMatch(workflow,/^\s+schedule:/m);assert.match(workflow,/workflow_dispatch/);
});
