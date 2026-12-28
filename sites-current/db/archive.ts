import {getBindings} from './runtime';
import {archiveEditionEvidence} from '../lib/archive-evidence.mjs';

/** Only evidence referring to the exact snapshot read by the archive. No writes. */
export async function readArchiveEvidence(editionAt: string|null) {
  if (!editionAt) return archiveEditionEvidence(null, []);
  try {
    const {db}=getBindings();
    const {results}=await db.prepare(`SELECT started_at, finished_at, outcome, mode, snapshot_at, provider_checked_at
      FROM macro_refresh_attempts WHERE snapshot_at = ? ORDER BY finished_at DESC LIMIT 64`).bind(editionAt).all();
    return archiveEditionEvidence(editionAt, results);
  } catch {
    return {...archiveEditionEvidence(editionAt, []),status:'unavailable'};
  }
}
