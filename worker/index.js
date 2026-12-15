/* Free-plan receiver: JSON payload only, latest revision per capture, no GPT, no public reads. */
const MAX_BYTES=32768,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isObj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,keys)=>isObj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const int=(x,max=100000000)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
const text=(x,max)=>typeof x==="string"&&x.length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
const DIAG=new Set("page_loaded data_reset capture_surface capture_label capture_verified capture_rejected capture_stopped capture_ended capture_muted capture_unmuted session_start capture_size session_end chest_summary burst_summary capture_health trap_seen chest_open chest_close reward_recorded reward_unread reward_queued ocr_drop ocr_completed ocr_failed record_start record_stop record_error new_run replay_start js_error promise_error vision_error".split(" "));
export function validate(p){
 if(!exact(p,["id","sessionId","revision","version","counts","items","diagnostics"])||typeof p.id!=="string"||!UUID.test(p.id)||typeof p.sessionId!=="string"||!UUID.test(p.sessionId)||!int(p.revision)||p.revision<1||!["0.4.6-alpha","0.5.0-alpha","0.5.1-alpha","0.5.2-alpha","0.5.3-alpha","0.5.4-alpha","0.5.5-alpha","0.5.6-alpha","0.5.7-alpha","0.5.8-alpha","0.5.9-alpha","0.6.0-alpha","0.6.1-alpha","0.6.2-alpha","0.6.3-alpha"].includes(p.version))return false;
 if(!exact(p.counts,["0.5.2-alpha","0.5.3-alpha","0.5.4-alpha","0.5.5-alpha","0.5.6-alpha","0.5.7-alpha","0.5.8-alpha","0.5.9-alpha","0.6.0-alpha","0.6.1-alpha","0.6.2-alpha","0.6.3-alpha"].includes(p.version)?["chests","items","unread","gold"]:["chests","items","unread"])||!Object.values(p.counts).every(x=>int(x))||!Array.isArray(p.items)||p.items.length>250||!isObj(p.diagnostics))return false;
 const names=new Set();let total=0;
 for(const x of p.items){if(!exact(x,["name","qty","locations"])||!text(x.name,80)||names.has(x.name)||(["0.5.2-alpha","0.5.3-alpha","0.5.4-alpha","0.5.5-alpha","0.5.6-alpha","0.5.7-alpha","0.5.8-alpha","0.5.9-alpha","0.6.0-alpha","0.6.1-alpha","0.6.2-alpha","0.6.3-alpha"].includes(p.version)&&x.name==="金幣")||!int(x.qty)||x.qty<1||!Array.isArray(x.locations)||x.locations.length>25||!x.locations.every(y=>text(y,80)))return false;names.add(x.name);total+=x.qty}
 if(total!==p.counts.items||Object.keys(p.diagnostics).length>DIAG.size||!Object.entries(p.diagnostics).every(([k,v])=>DIAG.has(k)&&int(v)))return false;
 return true
}
async function readBody(req){const len=req.headers.get("Content-Length");if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_BYTES))throw Error("size");if(!req.body)throw Error("body");const r=req.body.getReader();let n=0;const parts=[];try{for(;;){const {done,value}=await r.read();if(done)break;n+=value.byteLength;if(n>MAX_BYTES){await r.cancel();throw Error("size")}parts.push(value)}}finally{r.releaseLock()}const bytes=new Uint8Array(n);let pos=0;for(const x of parts){bytes.set(x,pos);pos+=x.byteLength}return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}
export default {async fetch(req,env){
 const origin=req.headers.get("Origin"),allowed=env.ALLOWED_ORIGIN||"https://saveme445.github.io",okOrigin=origin===allowed;
 const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Vary":"Origin",...(okOrigin?{"Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"600"}:{})};
 const reply=(code,error)=>new Response(JSON.stringify(error?{ok:false,error}:{ok:true}),{status:code,headers});
 if(new URL(req.url).pathname!=="/api/reports")return reply(404,"not_found");
 if(!okOrigin)return reply(403,"origin");
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,"method");
 if(!/^(?:application\/json|text\/plain)(?:\s*;|$)/i.test(req.headers.get("Content-Type")||""))return reply(415,"json_required");
 // CORS is not authentication. A configured per-IP rate limiter is required before accepting reports.
 if(!env.REPORT_LIMITER||!env.DB)return reply(503,"receiver_not_configured");
 try{const ip=req.headers.get("CF-Connecting-IP");if(!ip)return reply(403,"missing_client");const rate=await env.REPORT_LIMITER.limit({key:ip});if(!rate.success)return reply(429,"rate_limit")}catch{return reply(503,"rate_limit_unavailable")}
 let p;try{p=await readBody(req)}catch(e){return reply(e.message==="size"?413:400,"invalid_body")}
 if(!validate(p))return reply(422,"invalid_report");
 try{
  await env.DB.prepare("INSERT INTO capture_reports (session_id,revision,id,version,payload) VALUES (?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET revision=excluded.revision,id=excluded.id,version=excluded.version,payload=excluded.payload,received_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE excluded.revision>capture_reports.revision").bind(p.sessionId,p.revision,p.id,p.version,JSON.stringify(p)).run();
  return reply(200)
 }catch{return reply(503,"storage_unavailable")}
}};
