/* Independent evaluation; never imports the game's name templates. */
(function(root){
"use strict";
function normalize(s){return String(s??"").normalize("NFKC").replace(/\s+/gu,"").replace(/[×＊*]/g,"x").replace(/[！]/g,"!")}
function parse(raw){
 const s=normalize(raw),m=s.match(/^(?:獲得了|获得了|獲得|获得)(.+)!!$/u);if(!m)return null;let body=m[1],name,qty;
 const gold=body.match(/^([1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)金幣$/u),item=body.match(/^(.+?)[xX]([1-9]\d*)$/u);
 if(gold){name="金幣";qty=Number(gold[1].replace(/,/g,""))}else if(item){name=item[1];qty=Number(item[2])}else{name=body;qty=1;if(/[xX\d]/.test(body))return null}
 if(!name||name.length>40||!/\p{Script=Han}/u.test(name)||/[!?<>{}=\uFFFD]/.test(name)||!Number.isSafeInteger(qty)||qty<1||qty>999999)return null;return{name,qty}
}
function validatePack(pack){
 if(pack?.schema!=="daphne-ocr-benchmark-v1"||!Array.isArray(pack.samples)||!pack.samples.length||pack.samples.length>200)return false;
 const groups=new Map();for(const s of pack.samples){if(typeof s.id!=="string"||!/^v\d{2}e\d{2}$/.test(s.id)||![0,1].includes(s.frame)||!Number.isFinite(s.time)||typeof s.expected?.name!=="string"||s.expected.name.length>40||!Number.isSafeInteger(s.expected.qty)||s.expected.qty<1||s.expected.qty>999999||typeof s.png!=="string"||s.png.length>250000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.png))return false;if(!groups.has(s.id))groups.set(s.id,[]);groups.get(s.id).push(s)}
 return [...groups.values()].every(g=>g.length===2&&g[0].frame!==g[1].frame&&g[0].time!==g[1].time&&g[0].expected.name===g[1].expected.name&&g[0].expected.qty===g[1].expected.qty);
}
function evaluate(samples,outputs){const lookup=new Map(outputs.map(o=>[o.id+":"+o.frame,o])),rows=samples.map(s=>{const o=lookup.get(s.id+":"+s.frame),parsed=o&&!o.error?parse(o.raw):null;return{id:s.id,frame:s.frame,time:s.time,expected:s.expected,raw:o?.raw??"",parsed,correct:!!parsed&&parsed.name===s.expected.name&&parsed.qty===s.expected.qty,ms:o?.ms??null,error:o?.error??(o?null:"not-run"),details:o?.details??null}});
 const g=new Map();for(const r of rows){if(!g.has(r.id))g.set(r.id,[]);g.get(r.id).push(r)}
 let exactEvents=0,wrongEvents=0,unresolved=0;for(const a of g.values()){const [x,y]=a;if(a.length===2&&x.parsed&&y.parsed&&x.parsed.name===y.parsed.name&&x.parsed.qty===y.parsed.qty){if(x.correct&&y.correct)exactEvents++;else wrongEvents++}else unresolved++}
 return{frames:rows.length,processed:rows.filter(r=>r.error!=="not-run").length,exactFrames:rows.filter(r=>r.correct).length,events:g.size,exactEvents,wrongEvents,unresolved,rows};
}
function readingOrder(items){const q=items.map(o=>{const p=o.poly||[],xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);return{text:String(o.text||""),x:Math.min(...xs),y:ys.reduce((a,b)=>a+b,0)/Math.max(1,ys.length),h:Math.max(...ys)-Math.min(...ys)}});q.sort((a,b)=>a.y-b.y);const lines=[];for(const t of q){let line=lines.find(l=>Math.abs(l.y-t.y)<Math.max(8,Math.min(l.h,t.h)*.5));if(!line){line={y:t.y,h:t.h,items:[]};lines.push(line)}line.items.push(t)}return lines.map(l=>l.items.sort((a,b)=>a.x-b.x).map(t=>t.text).join("")).join("\n")}
root.DaphneOCRLab={normalize,parse,validatePack,evaluate,readingOrder};
})(globalThis);
