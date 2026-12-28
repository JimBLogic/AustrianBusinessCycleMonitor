import { SOURCE_POLICY_VERSION } from "@/lib/snapshot-policy.mjs";
import { isArchiveMode,readSourceValidationHistory } from "../../../db/runtime";
import { summarizeValidation } from "@/lib/source-validation.mjs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const history = await readSourceValidationHistory();
    const archive=isArchiveMode();
    const checkedAt=new Date().toISOString();
    return Response.json({ checkedAt, ...(archive?{archive:true,currentReading:false,readAt:checkedAt,lastRecordedCheckAt:history.find(row=>row.checks.length>0)?.checkedAt??null,scope:"historical-validation-only"}:{}), policy:SOURCE_POLICY_VERSION, candidates:summarizeValidation(history),
      note:(archive?"Archived records only; checkedAt is response time, not a provider check. ":"")+"Checks run with actual macro refreshes. No automatic primary replacement. A working endpoint is not a redistribution licence. FRED components share FRED outage risk." },
      {headers:{"Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}});
  } catch {
    return Response.json({status:"unavailable",candidates:[],note:"Durable validation history could not be read; no reliability claim."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
