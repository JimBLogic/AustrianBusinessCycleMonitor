import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveEditionEvidence} from '../lib/archive-evidence.mjs';
const edition='2026-12-04T07:58:52.946Z';
const now=Date.parse('2026-12-28T13:00:00.000Z');
const row={snapshot_at:edition,started_at:'2026-12-04T07:58:31.082Z',provider_checked_at:edition,finished_at:'2026-12-04T07:58:54.726Z',mode:'manual',outcome:'published'};
test('exact archived edition recognizes recorded manual evidence without scheduler claim',()=>{
 const proof=archiveEditionEvidence(edition,[row],now);assert.equal(proof.status,'recorded');assert.equal(proof.mode,'manual');assert.equal(proof.currentReading,false);assert.equal(proof.automaticRunProven,false);
});
test('reject malformed, future, unrelated, failed or reversed archived evidence',()=>{
 for(const invalid of [{snapshot_at:'2026-12-03T07:58:52.946Z'},{provider_checked_at:'2026-12-04'},{started_at:'2026-12-04T07:59:00.000Z'},{finished_at:'2026-12-29T00:00:00.000Z'},{mode:'unknown'},{outcome:'failed'},{provider_checked_at:'2026-12-04T07:58:53.000Z'},{finished_at:'2026-02-31T00:00:00.000Z'}])assert.equal(archiveEditionEvidence(edition,[{...row,...invalid}],now).status,'unverified');
 assert.equal(archiveEditionEvidence(edition,[],now).status,'unverified');
 assert.equal(archiveEditionEvidence(null,[row],now).status,'unavailable');
});
test('unchanged can refer to an older edition without pretending to create a new one',()=>{
 const later={...row,mode:'daily',outcome:'unchanged',started_at:'2026-12-05T04:00:00.000Z',provider_checked_at:'2026-12-05T04:01:00.000Z',finished_at:'2026-12-05T04:02:00.000Z'};
 const proof=archiveEditionEvidence(edition,[row,later],now);assert.equal(proof.outcome,'unchanged');assert.equal(proof.editionAt,edition);assert.equal(proof.providerCheckedAt,later.provider_checked_at);
});
