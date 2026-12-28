# ABCM archive maintenance — 2026-12-28

ABCM is intentionally frozen. BrangeCycle remains the active successor; neither Site was permitted to use the other as a live feed. No archived observations, stored model calculations, formula, database migration or automation schedule was changed. No provider requests were made by the archive review. Only public readbacks and local fixture tests were used.

## Release and verification

- Sites v110 → v111 → v112; final product 1.4.1, checkpoint 108; source `39e194205f75b514d3e8b69f6f085c4505510e17` (rollback source `a60b8aeee8c2b7e3998b0d18f17c540bcb7e27c2`).
- Final 274/274 application tests, typecheck, lint and verified production build passed. 51/51 root policy checks passed, including explicit static navigation exception and negative peer API check; 119 executable/deployment files scanned by project isolation. The test Worker uses synthetic D1 rows and intercepted provider requests; archived GETs retain rows, POST is rejected and zero provider calls are made.
- Public archive `/api/data`, `/api/health`, `/api/data-manifest`, `/api/bitcoin`, `/api/source-health` returned HTTP 200 after publication. `archive=true`, `currentReading=false`, exact historic edition 2026-12-04T07:58:52.946Z. The historical manual provider check is recorded against this edition; no scheduler claim. Runtime/read-age status STALE, historical edition health DEGRADED. No reason to reactivate collection.
- Exact canonical comparison: 13 archive contract fields match, 20 series / 77,726 series observations, stored composite 53 unchanged. Archive series SHA-256 `e7b989e2373a7c2b25a6b2359c705fa565ed44ff46a659d5442fc8d9b73fbd3c`; archive derived SHA-256 `1963e68df98637997e2197066083690a547664d93c552993b16d15869d01cbae`.
- BrangeCycle public data before/after: 16 series / 16,241 observations, 51/100 composite, 87% coverage, original timestamp, series, derived values and provenance remain identical. Canonical series SHA-256 `b804a11f1520df281c02a95f65711a3067d5dea05e6e65dd4039ddb556dc53ef`. No change to its publication or GitHub repository.
- The root integrity watch now expects the archive checkpoint and distinguishes age today from archived freshness. The old production CLI defaults to read-only, and public browser write tests are disabled by the write policy; candidate-only tests retain their coverage.

## Reproduction

Run `cd sites-current && npm run install:ci && npm run typecheck && npm run lint && npm test`. With local JSON captures only, run `node scripts/verify-archive-parity.mjs ABCM-before.json ABCM-after.json Brange-before.json Brange-after.json`. Raw archived datasets and provider terms are not redistributed in this report. Source availability and redistribution rights remain separate; this review does not grant data licences or change BrangeCycle's restrictions.

Desktop live verification (1363 CSS px): both ES/EN rendered the historical edition, stored quote and disabled provider labels, with no document horizontal overflow. The last visual fix was released as v112. No physical-device/mobile viewport verification was performed in this review.
