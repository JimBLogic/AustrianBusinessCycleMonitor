# Austrian Business Cycle Monitor

**Idioma:** [English](README.md) · Español

Archivo macroeconómico histórico bilingüe, con itinerarios de aprendizaje respaldados por fuentes y un despliegue de pila completa reproducible y documentado. **ABCM es de solo lectura.** Para consultar el monitor activo, visita [BrangeCycle](https://brangecycle.jimblogic.chatgpt.site/es/monitor-macro).

La aplicación pública muestra instantáneas deterministas derivadas de observaciones oficiales. Cada indicador incluye su fecha de observación, vigencia de los datos, fórmula y procedencia de la fuente primaria. Los datos de entrada ausentes o desactualizados se identifican explícitamente; la aplicación no fabrica valores de sustitución aparentemente plausibles.

## Aplicación pública actual en Sites

El código fuente mantenido de la aplicación publicada se encuentra en
[`sites-current/`](sites-current/README.md). Contiene la interfaz bilingüe completa, el backend Worker/API, persistencia D1 para las instantáneas macroeconómicas compartidas, preferencias exclusivamente locales,
48 preguntas de aprendizaje con fuentes, SEO por ruta, comprobaciones de integridad y herramientas de compilación con versiones fijadas.

- Aplicación pública: <https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/>
- Integridad en ejecución: <https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/api/health>
- Referencia histórica de reconstrucción local de la pila completa (no es una instrucción para reanudar la recopilación): `cd sites-current && npm run install:ci && npm run dev`
- Guía completa de reconstrucción y alojamiento: [`sites-current/README.md`](sites-current/README.md)
- Comprobaciones automatizadas en escritorio, iPhone/WebKit y Android/Chromium: [`qa/`](qa/README.md).
- ABCM ya no recopila ni publica nuevas observaciones. Se conserva la edición almacenada; la cobertura histórica no equivale a datos actuales del mercado. La comprobación de integridad es de solo lectura. Consulta el [mantenimiento del archivo](sites-current/docs/PUBLIC_ARCHIVE_20261204.md).

No deduzcas la versión activa del título de un README. El valor canónico en el código fuente se encuentra en [`sites-current/app/version.ts`](sites-current/app/version.ts), y el valor desplegado lo devuelve `/api/health`. Los directorios numerados, como
`sites-v25/`, son referencias históricas congeladas, no rutas de despliegue admitidas.

La aplicación publicada en Sites ofrece dos itinerarios de aprendizaje de seis módulos, con 24 preguntas bilingües cada uno, orden aleatorio de las preguntas y respuestas, explicaciones, enlaces a las fuentes y revisión de errores. El progreso de los cuestionarios permanece únicamente en la memoria del navegador. La aplicación no añade cookies ni servicios de analítica; la página de privacidad explica por separado la analítica del alojamiento.

Como referencia histórica de alojamiento independiente, consulta la guía de Docker/VPS en `sites-current/README.md` y la opción de compilación `ABCM_PUBLIC_ORIGIN` que documenta. GitHub Pages no puede servir su API de Worker ni su base de datos D1.

La implementación de Sites coexiste con el proceso histórico de Flask/React/FRED descrito a continuación. Esa imagen independiente tiene incidencias de calidad y dependencias sin resolver, y CI bloquea su publicación. Consulta la [evaluación de seguridad](docs/releases/abcm-v90-20261013/security-disposition.md).
Elige un único entorno de ejecución completo; no publiques la interfaz de una de las rutas conectada a un backend no documentado de la otra.

## Mapa del repositorio

- `apps/` — API Flask, ingesta de datos de confianza de FRED, repositorios SQLite e instantáneas deterministas.
- `packages/frontend/` — interfaz React histórica del proceso independiente de Flask; no es el paquete público de Sites.
- `sites-current/` — código fuente mantenido de la aplicación publicada de pila completa en Sites.
- `sites-v25/` — instantánea histórica congelada; no es la ruta de código actual.
- `docs/` — documentación técnica, operativa y educativa mantenida.
- `archive/` — experimentos de la etapa de Copilot, lanzadores, informes y material de despliegue sustituido, conservados como referencia. Nada de este directorio forma parte del entorno de ejecución admitido.

Consulta el [índice de documentación](docs/INDEX.md) para conocer las guías mantenidas y la [guía del archivo](archive/README.md) antes de reutilizar código histórico.

## Proceso histórico de Flask/React

```text
Observaciones de FRED
    ↓
registro versionado de series
    ↓
almacén SQLite de observaciones y versiones históricas de los datos
    ↓
registro determinista de métricas
    ↓
instantánea analítica inmutable
    ↓
API Flask de solo lectura
    ↓
panel React bilingüe validado
```

El punto de entrada público de React no monta deliberadamente el panel experimental antiguo. El material sustituido de la etapa de Copilot se conserva en `archive/` como referencia y se excluye del entorno de ejecución admitido.

## Qué muestra el panel público

- Tasa efectiva de los fondos federales.
- Rentabilidades de los bonos del Tesoro estadounidense a 10 y 2 años.
- Utilización de la capacidad productiva.
- Variaciones interanuales de M2, IPC, producción industrial y deuda total.
- Diferencial de rentabilidad del Tesoro a 10 y 2 años (10Y–2Y).
- Una aproximación ex post al tipo real de los fondos federales, identificada explícitamente como tal.
- Cobertura de la instantánea, fecha de conocimiento, versión de la metodología, fórmulas, versiones históricas de los datos y enlaces a las fuentes.
- Textos contextuales en inglés y español.

**No** pretende estimar el tipo de interés natural, predecir recesiones con certeza ni ofrecer asesoramiento financiero personalizado.

## Desarrollo local histórico de Flask/React

> **Solo como referencia del archivo.** Los comandos siguientes documentan el proceso histórico independiente. No ejecutes comandos de ingesta ni del actualizador para reactivar ABCM; el archivo público permanece en solo lectura. La imagen antigua tiene incidencias de calidad y dependencias sin resolver y CI bloquea su publicación.

### Requisitos

- Python 3.11+
- Node.js 20+
- Una clave de API gratuita de FRED

### Backend y datos de confianza

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt

export FRED_API_KEY="your-real-key"
python -m apps.jobs.ingest_fred
python -m apps.jobs.build_trusted_snapshot
```

### Interfaz

```bash
cd packages/frontend
npm ci
npm run dev
```

Vite redirige `/api` a `http://localhost:5002` mediante un proxy.

En el procedimiento histórico, la composición de producción de Flask se ejecutaba en otra terminal:

```bash
python entrypoint.py
```

La dirección era `http://127.0.0.1:8080` para el desarrollo con Vite o `http://127.0.0.1:5002` tras compilar la interfaz.

## Despliegue histórico de producción de Flask/React

El diseño histórico de despliegue para proyectos pequeños utilizaba Docker Compose, un volumen SQLite persistente, un proceso actualizador independiente y Caddy para HTTPS automático.

```bash
cp .env.production.example .env.production
# Edit DOMAIN, FRED_API_KEY, and SECRET_KEY
docker compose --env-file .env.production -f compose.production.yml up -d --build
```

Consulta [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) como referencia para DNS, verificación, actualizaciones y copias de seguridad.

## Comandos históricos de validación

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

- `GET /api/health` — respuesta de comprobación de actividad.
- `GET /api/status` — estado de la aplicación.
- `GET /api/trusted-snapshots/latest` — última instantánea determinista persistida.
- `GET /api/trusted-snapshots/{snapshot_id}` — instantánea inmutable por identificador.

Las rutas de instantáneas de confianza abren SQLite en modo de solo lectura y nunca llaman a FRED ni ejecutan cálculos durante una petición.

## Política de traducción

La aplicación de producción admite inglés y español. Los recursos de traducción se mantienen con conjuntos de claves equivalentes, y cada métrica de confianza tiene una etiqueta y una explicación contextual en ambos idiomas. La notación de las fórmulas y los identificadores de series de los proveedores permanecen sin cambios porque constituyen evidencia técnica, no texto narrativo.

## Persistencia y escalabilidad históricas

SQLite es adecuado para un despliegue web y un actualizador que compartan un volumen persistente. No deben ejecutarse varias réplicas del actualizador. Para escalar horizontalmente los procesos de la aplicación o las ingestas programadas, el diseño histórico requería migrar a PostgreSQL previamente.

## Notas de seguridad

- Mantén `.env.production` y las credenciales de API fuera de Git.
- El contenedor se ejecuta con un usuario sin privilegios de root.
- Caddy añade HTTPS y cabeceras básicas de seguridad para el navegador.
- La ingesta de FRED se realiza fuera del procesamiento de las peticiones HTTP.
- No se incorpora al repositorio ninguna base de datos generada ni credencial del proveedor.

## Licencia

Consulta [LICENSE](LICENSE). Se conserva el marcador de titularidad original; consulta [fuentes y atribución a terceros](THIRD_PARTY_NOTICES.md#español) para conocer el alcance, los avisos existentes y los derechos de datos pendientes.
