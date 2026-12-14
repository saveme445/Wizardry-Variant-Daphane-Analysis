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
function evaluate(samples,outputs){const lookup=new Map(outputs.map(o=>[o.id+":"+o.frame,o])),rows=samples.map(s=>{const o=lookup.get(s.id+":"+s.frame),parsed=o&&!o.error?parse(o.candidateRaw??o.raw):null;return{id:s.id,frame:s.frame,time:s.time,expected:s.expected,raw:o?.raw??"",candidateRaw:o?.candidateRaw??null,parsed,correct:!!parsed&&parsed.name===s.expected.name&&parsed.qty===s.expected.qty,ms:o?.ms??null,error:o?.error??(o?null:"not-run"),details:o?.details??null}});
 const g=new Map();for(const r of rows){if(!g.has(r.id))g.set(r.id,[]);g.get(r.id).push(r)}
 let exactEvents=0,wrongEvents=0,unresolved=0;for(const a of g.values()){const [x,y]=a;if(a.length===2&&x.parsed&&y.parsed&&x.parsed.name===y.parsed.name&&x.parsed.qty===y.parsed.qty){if(x.correct&&y.correct)exactEvents++;else wrongEvents++}else unresolved++}
 return{frames:rows.length,processed:rows.filter(r=>r.error!=="not-run").length,exactFrames:rows.filter(r=>r.correct).length,events:g.size,exactEvents,wrongEvents,unresolved,rows};
}
function readingOrder(items){const q=items.map(o=>{const p=o.poly||[],xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);return{text:String(o.text||""),x:Math.min(...xs),y:ys.reduce((a,b)=>a+b,0)/Math.max(1,ys.length),h:Math.max(...ys)-Math.min(...ys)}});q.sort((a,b)=>a.y-b.y);const lines=[];for(const t of q){let line=lines.find(l=>Math.abs(l.y-t.y)<Math.max(8,Math.min(l.h,t.h)*.5));if(!line){line={y:t.y,h:t.h,items:[]};lines.push(line)}line.items.push(t)}return lines.map(l=>l.items.sort((a,b)=>a.x-b.x).map(t=>t.text).join("")).join("\n")}
function editDistance(a,b){a=Array.from(a);b=Array.from(b);let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}return row[b.length]}
function breakdown(e){
 let names=0,quantities=0,parsed=0,edits=0,chars=0;const perItem=new Map();
 for(const r of e.rows){const k=r.expected.name;if(!perItem.has(k))perItem.set(k,{name:k,frames:0,exact:0,parsed:0,outputs:new Set()});const x=perItem.get(k);x.frames++;if(r.correct)x.exact++;if(r.raw)x.outputs.add(r.raw);
 if(r.parsed){parsed++;x.parsed++;names+=Number(r.parsed.name===r.expected.name);quantities+=Number(r.parsed.qty===r.expected.qty);edits+=editDistance(r.parsed.name,r.expected.name);chars+=Array.from(r.expected.name).length}}
 return{parsedFrames:parsed,exactNames:names,exactQuantities:quantities,nameCERParsed:chars?edits/chars:null,perItem:Array.from(perItem.values(),x=>({...x,outputs:[...x.outputs]}))}
}

function nameCandidate(raw,g,convert,segmented=false){
 if(!g||g.kind!=="item"||!g.parts)return null;
 const t=normalize(convert(String(raw||"")));let name=t;
 if(!segmented){const m=t.match(/^獲得了(.+?)(?:[xX]\d+)?!{1,2}$/u);if(!m)return null;name=m[1]}
 if(Array.from(name).length!==g.parts.nameW/19||!/^[\p{Script=Han}]+$/u.test(name))return null;
 return name;
}
function geometryCandidate(raw,g,convert,segmented=false,qtyOverride=null){
 if(!g)return null;const qty=g.qty??qtyOverride;
 if(!Number.isSafeInteger(qty)||qty<1||qty>999999)return null;
 if(g.kind==="currency")return "獲得了"+qty+"金幣!!";
 const name=nameCandidate(raw,g,convert,segmented);return name?"獲得了"+name+"x"+qty+"!!":null;
}
// Diagnostic only: threshold chosen on this development set, not calibrated.
function selective(e){const groups=new Map();for(const r of e.rows){if(!groups.has(r.id))groups.set(r.id,[]);groups.get(r.id).push(r)}
 let accepted=0,correct=0,wrong=0;const records=[];for(const [id,a] of groups){const [x,y]=a;const scores=a.map(r=>Number(r.details?.nameScore));const same=a.length===2&&x.parsed&&y.parsed&&x.parsed.name===y.parsed.name&&x.parsed.qty===y.parsed.qty;const pass=!!same&&scores.every(Number.isFinite)&&Math.min(...scores)>=.90&&Math.max(...scores)>=.92;
 if(pass){accepted++;if(x.correct&&y.correct)correct++;else wrong++}records.push({id,accepted:pass,scores,reason:pass?"agreement+score":same?"low-score":"missing-or-conflicting"})}
 return{accepted,correct,wrong,unresolved:groups.size-accepted,records}
}
function compareRuns(samples,runs){return runs.map(r=>{const evaluation=evaluate(samples,r.outputs||[]);return{metadata:r.metadata,evaluation,breakdown:breakdown(evaluation),selective:selective(evaluation)}})}
root.DaphneOCRLab={normalize,parse,validatePack,evaluate,readingOrder,editDistance,breakdown,compareRuns,nameCandidate,geometryCandidate,selective};
})(globalThis);
