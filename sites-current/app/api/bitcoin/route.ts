import { isArchiveMode,readLatestMacroSnapshot } from "../../../db/runtime";
import { loadBitcoinSpot } from "../../data/bitcoin-spot";
import { bitcoinDataStatus } from "../../../lib/observation-integrity.mjs";

export const dynamic = "force-dynamic";

async function readArchiveQuote(){
  const snapshot=await readLatestMacroSnapshot().catch(()=>null);
  const quote=snapshot?.metrics?.bitcoin;
  const price=typeof quote?.price==="number"&&Number.isFinite(quote.price)&&quote.price>0?quote.price:null;
  return Response.json({
    archive:true,currentReading:false,editionAt:snapshot?.requestedAt??null,
    price,priceObservedAt:price!==null?quote?.priceObservedAt??null:null,
    provider:price!==null?snapshot?.provenance?.bitcoinPrice??null:null,
    status:price!==null?"STALE":"UNAVAILABLE",failure_reason:price!==null?null:"No archived Bitcoin quote.",
    priceConsensus:price!==null?"stale":"unavailable",originalConsensus:quote?.priceConsensus??null,
    priceSpreadPercent:quote?.priceSpreadPercent??null,priceSources:quote?.priceSources??[],upstreams:[]
  },{status:price!==null?200:503,headers:{"Cache-Control":"no-store","X-ABCM-Archive":"true","X-Content-Type-Options":"nosniff"}});
}

export async function GET() {
  if(isArchiveMode())return readArchiveQuote();
  const spot = await loadBitcoinSpot(false);
  const previous = spot.price == null ? await readLatestMacroSnapshot().catch(() => null) : null;
  const retained = previous?.metrics?.bitcoin;
  const price = spot.price ?? retained?.price ?? null;
  return Response.json({
    price,
    priceObservedAt: spot.observedAt ?? retained?.priceObservedAt ?? null,
    provider: spot.price == null && price != null ? previous?.provenance?.bitcoinPrice : spot.provider,
    status: bitcoinDataStatus(price, spot.price == null ? "stale" : spot.consensus),
    failure_reason: spot.price == null ? "Live spot providers unavailable; last-known-good if present" : spot.consensus === "confirmed" ? null : `Spot quote quality: ${spot.consensus}`,
    priceConsensus: spot.price == null && price != null ? "stale" : spot.consensus,
    priceSpreadPercent: spot.spreadPercent,
    priceSources: spot.sources,
    upstreams: spot.upstreams,
  }, {
    status: price == null ? 503 : 200,
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
