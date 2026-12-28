import Link from "next/link";
import { APP_VERSION } from "../version";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/releases", "Versiones y novedades", "Historial de versiones, mejoras y política de cambios de ABCM.");

export default async function ReleasesPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const en = lang === "en";
  return <main className="privacy-shell" lang={en ? "en" : "es"}>
    <header className="privacy-header">
      <Link href={`/?lang=${en ? "en" : "es"}`}>← ABCM</Link>
      <Link href={`/releases?lang=${en ? "es" : "en"}`} hrefLang={en ? "es" : "en"}>{en ? "Español" : "English"}</Link>
    </header>
    <section className="privacy-intro">
      <span className="eyebrow">ABCM {APP_VERSION}</span>
      <h1>{en ? "What's new" : "Versiones y novedades"}</h1>
      <p>{en ? "A clear record of what changes, with the same care for data and provenance." : "Un registro claro de lo que cambia, con el mismo cuidado por los datos y su procedencia."}</p>
    </section>
    <div className="release-history">
      <article className="release-entry">
        <span className="eyebrow">1.4.1 · <time dateTime="2026-12-28">28/12/2026</time></span>
        <h2>{en ? "Archive labels on charts and quotes" : "Etiquetas históricas de gráficos y precios"}</h2>
        <p>{en ? "Chart and market labels refer to the stored edition. A retained Bitcoin quote is not missing or live; disabled providers are identified explicitly." : "Los gráficos y mercados se refieren a la edición guardada. Una cotización Bitcoin conservada no es un dato ausente ni actual; se identifican los proveedores desactivados."}</p>
      </article>
      <article className="release-entry">
        <span className="eyebrow">1.4.0 · <time dateTime="2026-12-28">28/12/2026</time></span>
        <h2>{en ? "Historical archive integrity" : "Integridad del archivo histórico"}</h2>
        <p>{en ? "Historical coverage is distinguished from today's health. Recorded evidence refers to the exact saved edition, and the old production runner cannot request a refresh. Original observations and scores are unchanged." : "La cobertura histórica se distingue del estado de hoy. La evidencia se vincula a la edición guardada exacta y el antiguo ejecutor no puede solicitar una actualización. Las observaciones y puntuaciones originales no cambian."}</p>
      </article>
      <article className="release-entry">
        <span className="eyebrow">1.3.0 · <time dateTime="2026-11-10">10/11/2026</time></span>
        <h2>{en ? "Durable daily update evidence" : "Evidencia duradera de actualización diaria"}</h2>
        <ul>
          <li>{en ? "Shared cross-worker collection lease, expiring lock recovery and bounded cooldowns." : "Bloqueo compartido entre Workers, recuperación de bloqueos caducados y pausas acotadas."}</li>
          <li>{en ? "Attempts and successful provider checks are stored separately from economic editions. An unchanged check preserves the original edition and observation dates." : "Los intentos y las consultas válidas se guardan separados de las ediciones. Una comprobación sin novedades conserva la edición y las fechas originales."}</li>
          <li>{en ? "Daily mode avoids duplicate collection. Madrid timestamps distinguish saved editions from source checks; task history remains the evidence of scheduled punctuality." : "El modo diario evita recopilaciones duplicadas. Las horas de Madrid distinguen ediciones guardadas y consultas; la puntualidad programada se acredita en el historial de la tarea."}</li>
        </ul>
        <p>{en ? "The economic model, weights, observation freshness rules, historical data and existing audience are retained." : "Se conservan el modelo económico, los pesos, las reglas de vigencia de observaciones, el histórico y el acceso existente."}</p>
      </article>
      <article className="release-entry">
        <span className="eyebrow">1.2.0 · <time dateTime="2026-11-06">06/11/2026</time></span>
        <h2>{en ? "Daily updates independent of GitHub" : "Actualización diaria independiente de GitHub"}</h2>
        <ul>
          <li>{en ? "Sites already collects provider data and retains editions in its database. The linked cloud task now targets 12:00 Madrid time, with verification and recovery at 13:00." : "Sites ya consulta los proveedores y conserva las ediciones en su base de datos. La tarea vinculada tiene como objetivo las 12:00 de Madrid, con comprobación y recuperación a las 13:00."}</li>
          <li>{en ? "The daily runner applies the same date and duplicate controls outside GitHub Actions." : "El ejecutor diario aplica los mismos controles de fecha y duplicados fuera de GitHub Actions."}</li>
          <li>{en ? "Health and source manifests document the execution architecture. Configuration is distinguished from evidence that a scheduled run actually happened." : "Estado y manifiesto documentan la arquitectura de ejecución. La configuración se distingue de la evidencia de una ejecución programada real."}</li>
        </ul>
        <p>{en ? "Economic models, source policies, historical observations and persistent database schemas are preserved." : "Se conservan los modelos económicos, las políticas de fuentes, las observaciones históricas y el esquema de la base de datos."}</p>
      </article>

      <article className="release-entry">
        <span className="eyebrow">1.1.0 · <time dateTime="2026-11-04">04/11/2026</time></span>
        <h2>{en ? "Recovery across days and sources" : "Recuperación entre días y fuentes"}</h2>
        <ul>
          <li>{en ? "An open tab can retry on a new daily window after exhausting the previous day's attempts, while respecting provider cooldowns." : "Una pestaña abierta puede reintentar en una nueva ventana diaria tras agotar los intentos del día anterior, respetando las pausas de los proveedores."}</li>
          <li>{en ? "Monthly revisions remain visible when providers label the same month with different days." : "Las revisiones mensuales siguen visibles cuando los proveedores etiquetan el mismo mes con días distintos."}</li>
          <li>{en ? "Refresh feedback follows the selected language, including during an active request." : "Los avisos de actualización siguen el idioma elegido, incluso durante una petición en curso."}</li>
          <li>{en ? "A targeted build dependency security patch, without changing the economic model." : "Parche de seguridad acotado en una dependencia de build, sin cambiar el modelo económico."}</li>
        </ul>
        <p>{en ? "Missing data remains missing and prior verified observations stay available during recovery." : "Los datos ausentes siguen identificados y las observaciones verificadas anteriores se conservan durante la recuperación."}</p>
      </article>
      <article className="release-entry">
        <span className="eyebrow">1.0.1 · <time dateTime="2026-10-30">30/10/2026</time></span>
        <h2>{en ? "A version you can follow" : "Una versión que puedes seguir"}</h2>
        <ul>
          <li>{en ? "The product now has a three-part version, separate from the hosting checkpoint." : "La aplicación estrena una versión de tres números, separada del checkpoint de alojamiento."}</li>
          <li>{en ? "Version and release notes are accessible from the monitor footer, in Spanish and English." : "La versión y las novedades se consultan desde el pie del monitor, en español e inglés."}</li>
          <li>{en ? "Health, data and the source manifest identify the same product version." : "Estado técnico, datos y manifiesto de fuentes identifican la misma versión del producto."}</li>
        </ul>
        <p>{en ? "This release preserves the economic model, source identities and data freshness rules." : "Esta entrega conserva el modelo económico, la identidad de las fuentes y las reglas de vigencia de los datos."}</p>
      </article>
      <article className="release-entry">
        <span className="eyebrow">1.0.0 · {en ? "Milestone: checkpoint 100" : "Hito: checkpoint 100"}</span>
        <h2>{en ? "The reference milestone" : "El hito de referencia"}</h2>
        <p>{en ? "Checkpoint 100 is the baseline for this versioning scheme. It includes bounded daily retries, validated source recovery, mobile interaction improvements and corrected spacing inside colored explanation panels." : "El checkpoint 100 es la base de esta nueva numeración. Incluye reintentos diarios limitados, recuperación validada de fuentes, mejoras de interacción móvil y márgenes corregidos dentro de los paneles de explicación coloreados."}</p>
      </article>
      <section className="release-entry" aria-labelledby="version-policy">
        <h2 id="version-policy">{en ? "How versions change" : "Cómo cambia la versión"}</h2>
        <dl className="release-policy">
          <div><dt>2.0.0</dt><dd>{en ? "Major changes: substantial new capabilities or changes to the model or architecture." : "Cambios mayores: nuevas capacidades sustanciales o cambios de modelo o arquitectura."}</dd></div>
          <div><dt>1.2.0</dt><dd>{en ? "Security fixes and medium-sized improvements." : "Correcciones de seguridad y mejoras de alcance medio."}</dd></div>
          <div><dt>1.1.1</dt><dd>{en ? "Small adjustments: spacing, copy and localized usability fixes." : "Ajustes pequeños: márgenes, textos y correcciones puntuales de uso."}</dd></div>
        </dl>
        <p>{en ? "These are examples of the next version in each category, not announced releases. A software version does not describe whether market data is fresh: each observation retains its own date and status." : "Son ejemplos del siguiente número en cada categoría, no anuncios de futuras entregas. La versión del programa no indica si los datos de mercado están al día: cada observación conserva su fecha y estado."}</p>
      </section>
    </div>
  </main>;
}
