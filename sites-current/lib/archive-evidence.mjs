/** Historical attempt evidence is not a current provider check or scheduler proof. */
function canonical(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value ? time : null;
}
export function archiveEditionEvidence(editionAt, attempts, now = Date.now()) {
  const edition = canonical(editionAt);
  const base = {scope:'historical-edition-only',editionAt:edition == null ? null : editionAt,currentReading:false,automaticRunProven:false};
  if (edition == null || edition > now) return {...base,status:'unavailable',providerCheckedAt:null,finishedAt:null,mode:null};
  const valid = attempts.filter(row => {
    if (!row || row.snapshot_at !== editionAt || !['daily','manual','recovery'].includes(row.mode) || !['published','unchanged'].includes(row.outcome)) return false;
    const start=canonical(row.started_at), check=canonical(row.provider_checked_at), finish=canonical(row.finished_at);
    return start != null && check != null && finish != null && start <= check && check <= finish && finish <= now && edition <= check && (row.outcome !== 'published' || edition === check);
  }).sort((a,b)=>b.finished_at.localeCompare(a.finished_at));
  const row=valid[0];
  return row ? {...base,status:'recorded',providerCheckedAt:row.provider_checked_at,finishedAt:row.finished_at,mode:row.mode,outcome:row.outcome} : {...base,status:'unverified',providerCheckedAt:null,finishedAt:null,mode:null};
}
