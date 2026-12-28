import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { validTimestamp } from '../lib/timestamp.mjs';
import { DAILY_REFRESH_HOUR } from '../lib/daily-refresh.mjs';

const origin = 'https://austrian-business-cycle-monitor.jimblogic.chatgpt.site';
const madridParts = date => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', hourCycle: 'h23',
}).formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
const sameDay = (a, b) => ['year', 'month', 'day'].every(key => a[key] === b[key]);

/** Late scheduled jobs must catch up; a current daily edition is verified once
 * more without forcing a second provider refresh. No snapshot date is invented. */
export function dailyDecision(snapshot, now = new Date()) {
  if(snapshot?.archive === true) return "archive-read-only";
  const local = madridParts(now);
  if (Number(local.hour) < DAILY_REFRESH_HOUR) return 'before-daily-window';
  const generated = validTimestamp(snapshot?.requestedAt);
  if (!generated || !Number.isFinite(generated.getTime()) || generated > now) return 'refresh';
  const edition = madridParts(generated);
  return sameDay(local, edition) && Number(edition.hour) >= DAILY_REFRESH_HOUR ? 'verify' : 'refresh';
}

// The exact same entry point works from any scheduler or local terminal.
// No GitHub event, token, repository checkout or Actions runner is required.
export async function runDailyProduction({
  archiveOnly = true,
  clock = () => new Date(),
  fetchSnapshot = async () => {
    const response = await fetch(`${origin}/api/data`, {
      cache: 'no-store', signal: AbortSignal.timeout(30_000),
    });
    return response.ok ? response.json() : null;
  },
  verify = refresh => {
    const script = fileURLToPath(new URL('./verify-production.mjs', import.meta.url));
    execFileSync(process.execPath, [script, ...(refresh ? ['--refresh'] : [])], {
      stdio: 'inherit', timeout: 180_000,
    });
  },
  log = console.log,
} = {}) {
  if(archiveOnly){
    const result={checkedAt:clock().toISOString(),dailyDecision:"archive-read-only"};
    log(JSON.stringify(result)); await verify(false); return result;
  }
  let decision = dailyDecision(null, clock());
  if (decision !== 'before-daily-window') {
    let snapshot = null;
    try { snapshot = await fetchSnapshot(); }
    catch { /* a failed read still requires the bounded refresh and verification */ }
    decision = dailyDecision(snapshot, clock());
  }
  const result = {checkedAt: clock().toISOString(), dailyDecision: decision};
  log(JSON.stringify(result));
  if (decision !== 'before-daily-window') await verify(decision === 'refresh');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runDailyProduction();
