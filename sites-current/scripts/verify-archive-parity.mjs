// Read-only comparison of local JSON captures; never contacts any network or writes data.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const digest=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const fields=['requestedAt','editionAt','observedAt','refreshMode','schemaVersion','engineVersion','contextModelVersion','series','latest','bitcoin','freshness','derived','provenance'];
const paths=process.argv.slice(2);
if(paths.length!==4)throw new Error('Usage: node scripts/verify-archive-parity.mjs ABCM-before.json ABCM-after.json Brange-before.json Brange-after.json');
const [before,after,brangeBefore,brangeAfter]=await Promise.all(paths.map(async path=>JSON.parse(await readFile(path,'utf8'))));
if(!before.archive||!after.archive||before.currentReading!==false||after.currentReading!==false)throw new Error('Not an archived edition');
const changed=fields.filter(key=>!Object.hasOwn(before,key)||!Object.hasOwn(after,key)||digest(before[key])!==digest(after[key]));
// Brange can legitimately publish naturally between captures. If so, separate review is required.
const changedBrange=['series','derived','provenance','requestedAt','observedAt','scores','editionAt'].filter(key=>Object.hasOwn(brangeBefore,key)||Object.hasOwn(brangeAfter,key)).filter(key=>digest(brangeBefore[key]??null)!==digest(brangeAfter[key]??null));
const count=Object.values(before.series).reduce((total,points)=>total+(Array.isArray(points)?points.length:0),0);
const report={status:changed.length||changedBrange.length?'REVIEW_REQUIRED':'PASS_ARCHIVE_AND_SUCCESSOR_PARITY',archiveEdition:before.editionAt,seriesCount:Object.keys(before.series).length,observations:count,archiveSeriesSha256:digest(before.series),archiveDerivedSha256:digest(before.derived),changedArchiveFields:changed,changedBrangeFields:changedBrange,brangeSeriesSha256:Object.hasOwn(brangeBefore,'series')?digest(brangeBefore.series):null,fieldsChecked:fields};
console.log(JSON.stringify(report,null,2));
if(changed.length||changedBrange.length)process.exitCode=1;
