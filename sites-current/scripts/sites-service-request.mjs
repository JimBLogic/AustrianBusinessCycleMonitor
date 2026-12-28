// The service token is read once from hidden stdin and is never persisted.
// The caller obtains a fresh same-Site token using Sites get_site.
import readline from 'node:readline';
const origin='https://austrian-business-cycle-monitor.jimblogic.chatgpt.site';
if(process.stdin.isTTY){
 const {execFileSync}=await import('node:child_process');
 execFileSync('stty',['-echo'],{stdio:['inherit','ignore','ignore']});
}
process.stdout.write('Ready for authorized request JSON on stdin (hidden input).\n');
const lines=readline.createInterface({input:process.stdin,terminal:false});
const input=await new Promise(resolve=>lines.once('line',resolve));lines.close();
const {token,path='/api/health',method='GET',daily=false}=JSON.parse(input);
if(typeof token!=='string'||!token)throw new Error('Missing supported Site service access');
if(!['/api/health','/api/data','/'].includes(path)||method!=='GET'||daily)throw new Error('ABCM archive permits read-only GET requests');
const url=new URL(path,origin);if(url.origin!==origin)throw new Error('Origin mismatch');
const headers={'OAI-Sites-Authorization':'Bearer '+token,'Cache-Control':'no-cache'};
const response=await fetch(url,{method,headers,redirect:'manual',signal:AbortSignal.timeout(30000)});
if(response.status>=300&&response.status<400)throw new Error('Site redirect blocked; credential not forwarded');
const raw=await response.text();let body;
try{body=JSON.parse(raw);}catch{body={html:raw.includes('ABCM'),madridEdition:raw.match(/Edición guardada.{0,250}/)?.[0],version:raw.includes('1.4.1')};}
if(path==='/api/data')body={siteRelease:body.siteRelease,appVersion:body.appVersion,requestedAt:body.requestedAt,refreshResult:body.refreshResult,refreshMode:body.refreshMode,providerCheckedAt:body.providerCheckedAt,updateEvidence:body.updateEvidence,modelInputsAvailable:body.provenance?.modelInputsAvailable,health:body.health,errorCode:body.errorCode};
console.log(JSON.stringify({checkedAt:new Date().toISOString(),method,path,status:response.status,retryAfter:response.headers.get('retry-after'),body}));
