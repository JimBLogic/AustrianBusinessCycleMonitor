# Austrian Business Cycle Monitor

**Language:** English · [Español](README.es.md)

A bilingual historical macroeconomic archive with sourced learning paths and a documented reproducible full-stack deployment. **ABCM is read-only.** For the active monitor, visit [BrangeCycle](https://brangecycle.jimblogic.chatgpt.site/es/monitor-macro).

The public application displays deterministic snapshots derived from official observations. Each indicator includes its observation date, freshness, formula, and primary-source lineage. Missing or stale inputs remain explicit; the application does not manufacture plausible replacement values.

## Current public Sites application

The maintained source of the live application is
[`sites-current/`](sites-current/README.md). It contains the full bilingual
frontend, Worker/API backend, D1 persistence for shared macro snapshots, local-only preferences,
48 sourced learning questions, per-route SEO, integrity checks, and locked build tooling.

- Live application: <https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/>
- Runtime integrity: <https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/api/health>
- Historical local full-stack reconstruction reference (not an instruction to restart collection): `cd sites-current && npm run install:ci && npm run dev`
- Complete reconstruction and hosting guide: [`sites-current/README.md`](sites-current/README.md)
- Automated desktop, iPhone/WebKit and Android/Chromium checks: [`qa/`](qa/README.md).
- ABCM no longer collects or publishes new observations. The stored edition is retained; historical coverage is not current market freshness. The integrity check is read-only. See [archive maintenance](sites-current/docs/PUBLIC_ARCHIVE_20261204.md).

Do not derive the active release from a README title. The canonical source value
is [`sites-current/app/version.ts`](sites-current/app/version.ts), and the
deployed value is returned by `/api/health`. Numbered directories such as
`sites-v25/` are frozen historical references, not supported deployment paths.

The live Sites application offers two six-module learning paths with 24 bilingual questions each, randomized question and answer order, explanations, source links, and mistake review. Quiz progress remains only in browser memory. The application adds no cookies or analytics; the privacy page separately explains hosting analytics.

For historical independent-hosting reference, see the Docker/VPS guide in `sites-current/README.md` and its documented `ABCM_PUBLIC_ORIGIN` build setting. GitHub Pages cannot serve its Worker API or D1 database.

The Sites implementation coexists with the historical Flask/React/FRED pipeline
below. That separate image has unresolved quality/dependency findings and its
publication is blocked by CI. See the [security disposition](docs/releases/abcm-v90-20261013/security-disposition.md).
Choose one complete runtime; do not publish a frontend from one path against an
undocumented backend from the other.

## Repository map

- `apps/` — Flask API, trusted FRED ingestion, SQLite repositories, and deterministic snapshots.
- `packages/frontend/` — historical React interface for the separate Flask pipeline; not the public Sites bundle.
- `sites-current/` — maintained source of the live full-stack Sites application.
- `sites-v25/` — frozen historical snapshot; not the current code path.
- `docs/` — maintained technical, operational, and educational documentation.
- `archive/` — preserved Copilot-era experiments, launchers, reports, and superseded deployment material. Nothing in this directory is part of the supported runtime.

See [the documentation index](docs/INDEX.md) for maintained guidance and [the archive guide](archive/README.md) before reusing historical code.

## Historical Flask/React pipeline

```text
FRED observations
    ↓
versioned series registry
    ↓
SQLite observation and vintage store
    ↓
deterministic metric registry
    ↓
immutable analytical snapshot
    ↓
read-only Flask API
    ↓
validated bilingual React dashboard
```

The public React entrypoint intentionally does not mount the experimental legacy dashboard. Superseded Copilot-era material is preserved under `archive/` for reference and is excluded from the supported runtime.

## What the public dashboard shows

- Effective federal funds rate.
- 10-year and 2-year Treasury yields.
- Capacity utilisation.
- M2, CPI, industrial production, and total debt annual changes.
- 10Y–2Y Treasury spread.
- An explicitly labelled ex-post real federal funds proxy.
- Snapshot coverage, knowledge date, methodology version, formulas, vintages, and source links.
- Contextual English and Spanish copy.

It does **not** claim to estimate the natural interest rate, predict recessions with certainty, or provide personalised financial advice.

## Historical Flask/React local development

> **Archive reference only.** The commands below document the separate historical pipeline. Do not run ingestion or updater commands to reactivate ABCM; the public archive remains read-only. The legacy image has unresolved quality/dependency findings and its publication is blocked by CI.

### Requirements

- Python 3.11+
- Node.js 20+
- A free FRED API key

### Backend and trusted data

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt

export FRED_API_KEY="your-real-key"
python -m apps.jobs.ingest_fred
python -m apps.jobs.build_trusted_snapshot
```

### Frontend

```bash
cd packages/frontend
npm ci
npm run dev
```

Vite proxies `/api` to `http://localhost:5002`.

The historical procedure ran the production Flask composition in another terminal:

```bash
python entrypoint.py
```

The documented addresses were `http://127.0.0.1:8080` for Vite development or `http://127.0.0.1:5002` after building the frontend.

## Historical Flask/React production deployment

The historical small-project deployment design used Docker Compose, a persistent SQLite volume, a separate updater process, and Caddy for automatic HTTPS.

```bash
cp .env.production.example .env.production
# Edit DOMAIN, FRED_API_KEY, and SECRET_KEY
docker compose --env-file .env.production -f compose.production.yml up -d --build
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for DNS, verification, updates, and backups.

## Historical validation commands

```bash
# Backend tests
pytest -q

# Frontend validation
cd packages/frontend
npm ci
npm run type-check
npm run test -- --run
npm run build

# Full production image
docker build -t austrian-cycle-monitor .
```

## API

- `GET /api/health` — liveness response.
- `GET /api/status` — application status.
- `GET /api/trusted-snapshots/latest` — latest persisted deterministic snapshot.
- `GET /api/trusted-snapshots/{snapshot_id}` — immutable snapshot by identifier.

Trusted snapshot routes open SQLite in read-only mode and never call FRED or run calculations during a request.

## Translation policy

The production surface supports English and Spanish. Translation resources are maintained with matching key sets, and every trusted metric has a contextual label and explanation in both languages. Formula notation and provider series identifiers remain unchanged because they are technical evidence rather than prose.

## Historical persistence and scaling

SQLite is appropriate for one web deployment plus one updater sharing a persistent volume. Do not run multiple updater replicas. Migrate to PostgreSQL before horizontally scaling application workers or scheduled ingestion.

## Security notes

- Keep `.env.production` and API credentials out of Git.
- The container runs as a non-root user.
- Caddy adds HTTPS and baseline browser security headers.
- FRED ingestion runs outside HTTP request handling.
- No generated database or provider credential is committed.

## Licence

See [LICENSE](LICENSE). Its original copyright placeholder is preserved; see [sources and third-party attribution](THIRD_PARTY_NOTICES.md) for scope, existing notices and unresolved data rights.
