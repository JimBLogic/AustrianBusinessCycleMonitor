# ABCM read-only archive
Production audience and URLs are unchanged. Public GET data and Bitcoin expose only the last recoverable stored snapshot with original dates; no live provider call, timer or refresh button remains. POST /api/data is rejected. Historical calculations are those captured in the edition; the latest edition is not asserted to represent today. The visible transition link discloses that BrangeCycle is private. No rows, backups or permissions are deleted, rewritten or transferred.

## Archive maintenance, 2026-12-28

ABCM is now the historical predecessor to the public BrangeCycle beta. This release does not reactivate collectors, change data, recompute scores, adjust provider rights or migrate the database. The archive retains the exact historic edition; the visible labels distinguish coverage at that edition from today's provider health.

- `/api/data` retains existing observations, original dates, calculations and provenance. `healthAsOf` identifies the historical health reference; `archiveEvidence` verifies ordered, canonical timestamps for the exact saved edition. `recorded` establishes a recorded check, not independent proof of an automatic execution. Missing/malformed evidence is not promoted.
- `/api/health` retains its existing age-today health semantics and adds `archiveHealth` for the edition time. The Bitcoin quote endpoint is archival, not live.
- `/api/source-health` separates response time from the last recorded validation and identifies historical scope. `/api/data-manifest` describes the read-only policy instead of advertising active refreshes.
- The synthetic D1/Worker test checks GETs, rejection of POST, no provider calls, unchanged rows, and exact edition evidence. The archive and successor compatibility script compares previously captured public JSON locally; it prints only digests, counts and changed field names, without publishing original datasets.

Run `npm run install:ci`, `npm run typecheck`, `npm run lint`, `npm test` and `node scripts/verify-archive-parity.mjs ABCM-before.json ABCM-after.json Brange-before.json Brange-after.json`. Do not run refresh or recovery jobs against the archive. A later legitimate BrangeCycle edition must be reviewed separately rather than treated as a regression or overwritten.

The default public maintenance CLI and service request helper are read-only, even on obsolete scheduled/manual dispatches. The root GitHub watch no longer imposes a 36-hour expiry on the frozen archive; local-candidate refresh tests remain available. No automation schedule is changed by this release.
