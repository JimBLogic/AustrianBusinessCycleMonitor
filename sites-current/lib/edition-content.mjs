// Only real observations, model outputs and source quality define an edition.
// Transport timing and a successful recheck alone do not create new history.
export function editionContent(snapshot) {
  const m = snapshot.metrics ?? {};
  const p = snapshot.provenance ?? {};
  const freshness = (m.freshness ?? []).map(({key, status, error, source}) => ({key, status, error, source}));
  const bitcoin = Object.fromEntries(Object.entries(m.bitcoin ?? {}).filter(([key]) => key !== "priceObservedAt" && key !== "priceSources"));
  return JSON.stringify({regime:snapshot.regime, scores:snapshot.scores,
    series:m.series, bitcoin, changes:m.changes, derived:m.derived, freshness,
    sourcePolicyVersion:p.sourcePolicyVersion, modelStatus:p.modelStatus,
    signalReady:p.signalReady, engineReady:p.engineReady});
}
