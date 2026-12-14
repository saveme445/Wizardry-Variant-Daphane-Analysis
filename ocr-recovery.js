/* Local retry of structured OCR evidence. No item-name dictionary or remote inference. */
(function(root){"use strict";
const normalize=s=>String(s??"").normalize("NFKC").replace(/\s+/gu,"");
function candidate(shot,nameRaw,qtyRaw,convert=s=>s){
 const name=normalize(convert(nameRaw));
 if(!Number.isInteger(shot.nameLength)||shot.nameLength<1||shot.nameLength>24||Array.from(name).length!==shot.nameLength||!/^\p{Script=Han}+$/u.test(name))return null;
 let qty;
 if(shot.implicit){if(shot.digits!==0&&shot.digits!=null)return null;qty=1}
 else{
 const q=normalize(qtyRaw),v=q.replace(/,/g,"");
 if(!Number.isInteger(shot.digits)||shot.digits<1||shot.digits>6)return null;
 if(Number.isSafeInteger(shot.qtyHint)&&shot.qtyHint>0&&shot.qtyHint<=999999&&String(shot.qtyHint).length===shot.digits){qty=shot.qtyHint;
 // If independent numeric OCR produced a plausible different number, don't ignore it.
 if(/^[1-9][0-9]*$/.test(v)&&v.length===shot.digits&&Number(v)!==qty)return null}
 else{if(!(shot.comma?/^[1-9][0-9]{0,2},[0-9]{3}$/.test(q):/^[1-9][0-9]*$/.test(q))||v.length!==shot.digits)return null;qty=Number(v)}
 }
 if(!Number.isSafeInteger(qty)||qty<1||qty>999999)return null;
 return{name,qty};
}
function consensus(attempts){
 const valid=attempts.filter(a=>a.value&&Number.isInteger(a.frame)&&a.frame>=0&&["raw","invert"].includes(a.variant));
 const groups=new Map();
 for(const a of valid){const k=JSON.stringify([a.value.name,a.value.qty]);if(!groups.has(k))groups.set(k,{value:a.value,frames:new Set(),variants:new Set(),pairs:new Set(),scores:[]});const g=groups.get(k);g.frames.add(a.frame);g.variants.add(a.variant);g.pairs.add(a.frame+":"+a.variant);g.scores.push(Number(a.score)||0)}
 const candidates=[...groups.values()].map(g=>({...g.value,frames:g.frames.size,variants:g.variants.size,observations:g.pairs.size,confidence:Math.round(100*Math.min(...g.scores))}));
 // Strict four-way agreement. Proposal only: scores are not calibrated probabilities.
 const g=[...groups.values()][0],proposal=groups.size===1&&g.frames.size===2&&g.variants.size===2&&g.pairs.size===4&&g.scores.every(x=>x>=.90)?{...g.value,confidence:Math.round(100*Math.min(...g.scores))}:null;
 return{proposal,candidates,reason:proposal?"four-way-agreement":groups.size>1?"conflict":"insufficient-evidence"};
}
function imageData(s){return typeof s==="string"&&s.length<=180000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s)}
async function canvas(s,variant){
 if(!imageData(s))throw Error("invalid-crop");const im=new Image();im.src=s;await im.decode();
 if(!im.width||!im.height||im.width*im.height>1000000)throw Error("invalid-dimensions");
 const c=document.createElement("canvas");c.width=im.width;c.height=im.height;const x=c.getContext("2d");x.filter=variant==="raw"?"invert(1)":"none";x.drawImage(im,0,0);return c;
}
async function load(){
 const [{PaddleOCR},cc]=await Promise.all([import("https://cdn.jsdelivr.net/npm/@paddleocr/paddleocr-js@0.4.2/+esm"),import("https://cdn.jsdelivr.net/npm/opencc-js@1.0.5/dist/esm/full.js")]);
 const convert=cc.Converter({from:"cn",to:"t"}),model=await PaddleOCR.create({lang:"ch",ocrVersion:"PP-OCRv6",ortOptions:{backend:"wasm",numThreads:1}});
 return{convert,close:()=>model.dispose(),read:async(s,variant)=>{const [r]=await model.predict(await canvas(s,variant),{textRecScoreThresh:0});const a=r?.items||[];if(a.length!==1)return{raw:a.map(x=>x.text).join("\n"),score:0};return{raw:String(a[0].text||""),score:Number(a[0].score)||0}}};
}
async function retry(shots,engine){
 const attempts=[];
 for(const s of shots.slice(0,2)){if(!Number.isInteger(s.frame)||!imageData(s.name))continue;for(const variant of ["raw","invert"]){const a={frame:s.frame,variant,nameRaw:"",qtyRaw:"",score:0,value:null};try{
 const n=await engine.read(s.name,variant);a.nameRaw=n.raw;
 const q=s.implicit?{raw:"",score:1}:imageData(s.qty)?await engine.read(s.qty,variant):{raw:"",score:0};a.qtyRaw=q.raw;
 a.value=candidate(s,n.raw,q.raw,engine.convert);
 const trusted=Number.isSafeInteger(s.qtyHint)&&s.qtyHint>0&&String(s.qtyHint).length===s.digits;a.score=Math.min(n.score,s.implicit||trusted?1:q.score)
 }catch(e){a.error=String(e.message||e).slice(0,150)}attempts.push(a)}}
 return{...consensus(attempts),attempts};
}
root.DaphneRecovery={candidate,consensus,retry,load,imageData};
})(globalThis);
