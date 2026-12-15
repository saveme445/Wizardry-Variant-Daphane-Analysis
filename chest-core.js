/* Daphne chest recorder. No timers for farming efficiency in this milestone. */
(function(root){
"use strict";
const VERSION="0.6.3-alpha", WIDTH=310, HEIGHT=23, LINE_W=300, LINE_H=10;
const PREFIX="000000055cb403371a4037f8e4003f1a6083f18c087d88c08118a4083388c180008800";
const RAW=[
["白堊的爪牙",45,112,76,"000000000000000000000000000055cb4030c07c2403806000000000371a4031887c75970080004618067f8e400318a65d960c8000c018043f1a608308bc59960da1e0c808043f18c083183857960180c0ce00047d88c083083051168381e2c60004118a408318345136c68000c200003388c18318325326418000d008040008800000000200000000000000"],
["蒼藍礦石",3,97,67,"0000000000000000000000002ae5a018de3d1100600000000dc6900c3c1a17410000c180cff1c8001e1d0ba1800030c023f1a60839cb8fd8c828106011f8c60408c707c8c41c180001f62302044293bce20e060000231481073178ee11040300003388c18398be4508800006010000400000000000000000000"],
["白堊的尋常雜物",3,126,95,"00000000000000000000000000000001572d00c301f090061509c6800000000371a4031887c75818d62d3a400102019fe39000c62997606639d4ff000608063f1a608308bc598ac647f09c3c182010fc63020c60e15e6b170f46f060608007d88c08308305131cd6773d43c1820004629020c60d14424259f425090200003388c1831832530b0942588c000820100002000000000004040800000000000"],
["白堊的爪牙",49,112,76,"0000000000000000000000000000558b4030c07c2403806000000000371a4031883c75970080004018046f8e400318a659960c8000d208043f1a608308bc59960da1e0d208043f18c083183857960180c0da00043d88c083083051168381e2c20004118a408318345136c68000c600003388c18318325326418000c008040008800000000200000000000000"],
["蒼藍礦石",1,83,67,"000000000000000000000ab16806378d4440180000dc6900c3c1a1741004031fc7200078742e86008063f1a60819cb8fd8c8100c7e31810231c1f23102001f62302044213fc62000008c52041cc5e3b84400003388c18398be45088100c000100000000000000000"],
["奈落蟲幼蟲",2,107,76,"000000000000000000000000000ab9680618094102212800000000dc6900c321e0ac443580020c033fc72000cc4a159ea6a000608063f1a60813db47f394de1e0410087e3181000118443288818100011f623020586d9fcbd3f8782000008c52041b45b3b9b27f000800003388c180e8b67f06cff003c1008001100008040000000000000000"]
];
function decode(hex,n){const a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=(parseInt(hex[i>>2]||"0",16)>>(3-(i&3)))&1;return a}
const prefix=decode(PREFIX,280), refs=RAW.map(([name,qty,w,split,hex])=>({name,qty,w,split,bits:decode(hex,w*10)}));
function dice(a,aw,b,bw,start,end,ax=0,ay=0,bx=0,by=0){
 let denom=0,hit=0;
 for(let y=0;y<10;y++)for(let x=start;x<end;x++){
 const u=a[(ay+y)*aw+ax+x]||0,v=b[(by+y)*bw+bx+x]||0;denom+=u+v;hit+=u&v
 }return denom?2*hit/denom:0
}
function poolRGBA(data,w,h){
 const ow=w>>1,a=new Uint8Array(ow*(h>>1)),stride=w*4;
 const bright=k=>.299*data[k]+.587*data[k+1]+.114*data[k+2]>125;
 for(let y=0,i=0;y<h-1;y+=2){let k=y*stride;for(let x=0;x<w-1;x+=2,k+=8,i++)a[i]=bright(k)||bright(k+4)||bright(k+stride)||bright(k+stride+4)?1:0}
 return a
}
function align(a,w=WIDTH,h=HEIGHT){let best={score:0,x:6,y:6};for(let y=1;y<=Math.min(11,h-10);y++)for(let x=1;x<=Math.min(11,w-28);x++){const score=dice(a,w,prefix,28,0,28,x,y);if(score>best.score)best={score,x,y}}return best}
function lineFrom(a,w,x,y){const out=new Uint8Array(LINE_W*LINE_H);for(let r=0;r<10;r++)for(let c=0;c<LINE_W&&x+c<w;c++)out[r*LINE_W+c]=a[(y+r)*w+x+c];return out}
function rightEdge(a){for(let x=LINE_W-1;x>=0;x--)for(let y=0;y<10;y++)if(a[y*LINE_W+x])return x+1;return 0}
function bang(a){const runs=[];let st=-1;for(let x=0;x<=LINE_W;x++){let on=false;if(x<LINE_W)for(let y=0;y<10;y++)on=on||!!a[y*LINE_W+x];if(on&&st<0)st=x;if(!on&&st>=0){runs.push([st,x]);st=-1}}if(runs.length<2)return false;const [p,q]=runs.slice(-2);if(p[0]<30||p[1]-p[0]>4||q[1]-q[0]>4||q[0]-p[0]<7||q[0]-p[0]>12)return false;for(const [l,r] of [p,q]){const rows=[];for(let y=0;y<10;y++)for(let x=l;x<r;x++)if(a[y*LINE_W+x]){rows.push(y);break}if(rows.length<4||rows.at(-1)-rows[0]<5)return false}return true}
function identify(a){const scores=refs.map(r=>{const n=dice(a,LINE_W,r.bits,r.w,0,r.split),s=dice(a,LINE_W,r.bits,r.w,r.split,r.w);let extra=0;for(let y=0;y<10;y++)for(let x=r.w;x<Math.min(r.w+18,LINE_W);x++)extra+=a[y*LINE_W+x];return {...r,n,s,extra,score:n*s}}).sort((a,b)=>b.score-a.score);const b=scores[0];return b.n>=.96&&b.s>=.94&&b.extra<=2&&b.score-scores[1].score>=.06?{name:b.name,qty:b.qty,method:"template",confidence:Math.round(100*b.score)}:null}
function inspect(a,w=WIDTH,h=HEIGHT){const p=align(a,w,h);if(p.score<.77)return {kind:"other",score:p.score};const mask=lineFrom(a,w,p.x,p.y),known=identify(mask),complete=!!known||bang(mask);return {kind:known?"known":complete?"complete":"partial",score:p.score,mask,width:rightEdge(mask),known,x:p.x,y:p.y}}
function samplingInterval(now,boostUntil,active){return active||now<boostUntil?30:125}
function normalizeName(s){return String(s||"").normalize("NFKC").replace(/\s+/g,"").trim()}
function parseReward(s,visualComplete=false){
 if(!visualComplete)return null;
 let t=normalizeName(s).replace(/[！]/g,"!").replace(/[×＊*]/g,"x");
 const pre=t.match(/^(?:獲得了|获得了|獲得|获得)/);if(!pre)return null;
 t=t.slice(pre[0].length);
 const ended=/!{1,2}$/.test(t);t=t.replace(/!{1,2}$/,"");
 let name=t,qty=1,m=t.match(/^(.+?)[xX](\d+)$/);
 if(m){name=m[1];qty=Number(m[2])}else if(!ended||/[xX\d]/.test(t))return null;
 if(!name||name.length>40||!/[一-龥ぁ-んァ-ヶ]/.test(name)||/[!?<>{}=]/.test(name)||!Number.isSafeInteger(qty)||qty<1||qty>999999)return null;
 return {name,qty,method:"ocr",...(name==="金幣"?{category:"currency"}:{})}
}
function trapRGBA(data){let orange=0,red=0,n=data.length/4;for(let i=0;i<data.length;i+=4){const r=data[i],g=data[i+1],b=data[i+2];if(r>190&&g>90&&g<220&&b<110&&r-b>90)orange++;if(r>140&&g<90&&b<100&&r-g>75)red++}return n>0&&orange/n>.08&&red/n>.012}
function likeness(a,b){return a&&b?dice(a,LINE_W,b,LINE_W,0,LINE_W):0}
function key(v){return v?v.name+"\u0000"+v.qty:""}
class Tracker{
 constructor({onChange=()=>{},onOCR=()=>{},onLog=()=>{},run="R001",map="未確認地圖"}={}){this.onChange=onChange;this.onOCR=onOCR;this.onLog=onLog;this.run=run;this.map=map;this.mapSource=map==="未確認地圖"?"unknown":"manual";this.events=[];this.current=null;this.message=null;this.trapAt=-Infinity;this.trapOn=false;this.lastAt=0;this.lastReward=-Infinity;this.seq=0;this.messageSeq=0;this.pendingGap=false}
 emit(){this.onChange(this.events)}
 newChest(at){const e={id:"C"+String(++this.seq).padStart(3,"0"),run:this.run,map:this.map,mapSource:this.mapSource,origin:"unknown",source:at-this.trapAt<10000?"trap-confirmed":"unverified",captureMode:this.captureMode||"unknown",start:at,end:null,status:"open",messages:[]};this.current=e;this.events.push(e);this.message=null;this.onLog("chest_open",e.source);this.emit();return e}
 newMessage(at){const m={id:"M"+String(++this.messageSeq),at,status:"partial",value:null,raw:null,best:null,provisional:null};this.message=m;this.current.messages.push(m);return m}
 finishMessage(){const m=this.message;if(!m)return;if(m.status==="partial"||m.status==="review"){const reason=m.status;m.status="unread";this.onLog("reward_unread",reason)}else if(m.status==="candidate"){m.status="ocr_pending";this.onOCR({id:m.id,at:m.at,snapshot:m.best?.snapshot,snapshots:m.best?.snapshots||[]});this.onLog("reward_queued","ocr")}m.best=null;m.provisional=null;this.message=null;this.emit()}
 close(at,reason="gap"){if(!this.current)return;this.finishMessage();this.current.end=at;this.current.status=reason==="gap"?"observed_end":"interrupted";this.onLog("chest_close",this.current.status);this.current=null;this.pendingGap=false;this.emit()}
 observe(o,at){
 if(!Number.isFinite(at)||at<this.lastAt)return;this.lastAt=at;
 const reward=["known","complete","partial"].includes(o.kind);
 if(this.current&&at-this.lastReward>=1600&&(!reward||this.pendingGap))this.close(this.lastReward,"gap");
 if(o.kind==="trap"){if(!this.trapOn){if(this.current)this.close(at,"gap");this.trapAt=at;this.onLog("trap_seen","")}this.trapOn=true;return}
 if(this.trapOn){this.trapOn=false;this.trapAt=at}
 if(!["known","complete","partial"].includes(o.kind)){if(this.current)this.pendingGap=true;return}
 this.lastReward=at;this.pendingGap=false;if(!this.current)this.newChest(at);
 let m=this.message;
 if(m){
 const existing=m.value||m.reviewCandidate,incoming=o.known||o.candidateKnown;const same=existing&&incoming&&key(existing)===key(incoming);
 const changedKnown=incoming&&((existing&&!same)||(m.provisional&&m.provisional.key!==key(incoming)));
 const changedComplete=(m.status==="recorded"||m.status==="candidate"||m.status==="review")&&o.kind!=="partial"&&!same&&likeness(m.best?.mask,o.mask)<.77;
 const reset=(m.status==="recorded"||m.status==="candidate"||m.status==="review"||m.provisional)&&o.kind==="partial"&&o.width<(m.best?.width||0)*.73;
 if(changedKnown||changedComplete||reset){this.finishMessage();m=null}
 }
 if(!m)m=this.newMessage(at);
 if(o.reviewOnly&&o.candidateKnown){if(m.status!=="recorded"){m.status="review";m.reviewCandidate={...o.candidateKnown};m.provisional=null;m.best={mask:o.mask,width:o.width,snapshot:null};this.emit()}return}
 if(o.known){
 if(m.status!=="recorded"){
 const k=key(o.known),p=m.provisional;
 if(!p||p.key!==k||at-p.last>400){m.provisional={key:k,count:1,last:at,confidence:o.known.confidence}}
 else if(at>p.last){p.count++;p.last=at;p.confidence=Math.min(p.confidence,o.known.confidence)}
 if(m.provisional.count>=2){m.status="recorded";m.value={...o.known,confidence:m.provisional.confidence};m.reviewCandidate=null;m.provisional=null;this.onLog("reward_recorded","template");this.emit()}
 }
 m.best={mask:o.mask,width:o.width,snapshot:null};return
 }
 if(o.kind==="complete"&&m.status!=="recorded"){
 const firstComplete=m.status!=="candidate";m.status="candidate";m.provisional=null;
 const old=m.best,compatible=old?.snapshot&&likeness(old.mask,o.mask)>=.90&&Math.abs(old.width-o.width)<=2;
 if(firstComplete||!old?.snapshot||!compatible){const snapshot=typeof o.snapshot==="function"?o.snapshot():o.snapshot;if(snapshot)m.best={mask:o.mask,width:o.width,snapshot,snapshots:[snapshot],lastAt:at}}
 else if(at>old.lastAt&&(old.snapshots?.length||0)<4){const snapshot=typeof o.snapshot==="function"?o.snapshot():o.snapshot;if(snapshot){old.snapshots=(old.snapshots||[old.snapshot]).concat(snapshot);old.lastAt=at}}
 }else if(m.status==="partial"&&(!m.best||o.width>=m.best.width))m.best={mask:o.mask,width:o.width,snapshot:null};
 }
 resolve(id,text,confidence,secondText="",secondConfidence=0){return this.resolveAttempts(id,[{text,conf:confidence,frame:0},{text:secondText,conf:secondConfidence,frame:1}])}
 resolveAttempts(id,attempts,evidenceFactory=null){const m=this.events.flatMap(e=>e.messages).find(x=>x.id===id);if(!m||m.status!=="ocr_pending")return;
  m.ocrAttempts=attempts.slice(0,8).map(a=>({text:String(a.text||"").slice(0,250),nameRaw:String(a.nameRaw||"").slice(0,150),qtyRaw:String(a.qtyRaw||"").slice(0,40),conf:Math.max(0,Math.min(100,Number(a.conf)||0)),frame:Number.isInteger(a.frame)?a.frame:-1,valid:a.valid!==false,variant:String(a.variant||"").slice(0,30)}));
  const decision=ocrDecision(m.ocrAttempts);m.raw=m.ocrAttempts[0]?.text||"";m.ocrDecision=decision.reason;
  if(decision.value){m.value={...decision.value};m.status="recorded";this.onLog("reward_recorded","ocr")}
  else{m.status="unread";m.value=null;m.reviewCandidates=decision.candidates;try{const evidence=typeof evidenceFactory==="function"?evidenceFactory():null;if(Array.isArray(evidence)&&evidence.length)m.ocrEvidence=evidence.slice(0,2)}catch{}this.onLog("reward_unread","ocr")}
  this.emit()
 }
 acceptRecovery(id){
 const m=this.events.flatMap(e=>e.messages).find(x=>x.id===id);if(!m||m.status!=="unread"||!m.recovery?.proposal)return false;
 const p=m.recovery.proposal,v=parseReward("獲得了"+p.name+"x"+p.qty+"!!",true);
 if(!v||v.name!==p.name||v.qty!==p.qty||!Number.isSafeInteger(p.qty))return false;
 m.value={...v,method:"manual-recovery",confidence:p.confidence};m.status="recorded";m.recovery.confirmedAt=new Date().toISOString();this.onLog("reward_recovery_confirmed","");this.emit();return true
 }
 stop(at=this.lastAt){this.close(at,"stop")}
 nextRun(run,map){this.stop();this.run=run;this.map=map;this.mapSource=map==="未確認地圖"?"unknown":"manual";this.trapAt=-Infinity;this.trapOn=false;this.lastReward=-Infinity}
}
// No item-name allowlist. Votes are on exact normalized name + quantity,
 // never on nearest string or similarity to a known item.
function ocrDecision(attempts){
 const groups=new Map(),observed=new Set();for(const a of attempts){const v=parseReward(a.text,true);if(!v||a.valid===false||!Number.isInteger(a.frame)||a.frame<0)continue;const k=key(v);observed.add(k);if(!groups.has(k))groups.set(k,{...v,frames:new Map(),strong:new Set()});const g=groups.get(k),conf=Math.max(0,Math.min(100,Number(a.conf)||0));g.frames.set(a.frame,Math.max(conf,g.frames.get(a.frame)||0));if(conf>=80)g.strong.add(a.frame)}
 const candidates=Array.from(groups.values(),g=>({name:g.name,qty:g.qty,frames:g.frames.size,strongFrames:g.strong.size,confidence:Math.max(...g.frames.values())})).sort((a,b)=>b.strongFrames-a.strongFrames||b.frames-a.frames||b.confidence-a.confidence);
 const eligible=Array.from(groups.values()).filter(g=>g.strong.size>=2);
 // Conflicting plausible readings remain visible, not silently merged.
 if(eligible.length===1&&observed.size===1){const g=eligible[0];return{reason:"agreement",value:{name:g.name,qty:g.qty,method:"ocr",confidence:Math.round(Math.min(...Array.from(g.strong,f=>g.frames.get(f)))),...(g.category?{category:g.category}:{})},candidates}}
 return{reason:observed.size>1?"conflict":candidates.length?"insufficient-agreement":"no-parse",value:null,candidates}
}
function isCurrency(v){return v?.category==="currency"||v?.name==="金幣"}
function pivot(events){const names=[...new Set(events.flatMap(e=>e.messages.filter(m=>m.status==="recorded"&&m.value&&!isCurrency(m.value)).map(m=>m.value.name)))];const rows=events.map(e=>{const items=Object.create(null);let unknown=0,gold=0;for(const m of e.messages){if(m.status==="recorded"&&m.value){if(isCurrency(m.value))gold+=m.value.qty;else items[m.value.name]=(items[m.value.name]||0)+m.value.qty}else unknown++}return {...e,items,unknown,gold}});const totals=Object.create(null);for(const r of rows)for(const [n,q] of Object.entries(r.items))totals[n]=(totals[n]||0)+q;return {names,rows,totals,gold:rows.reduce((n,r)=>n+r.gold,0)}}
// Aggregate recognized item quantities and distinct recorded locations.
function itemSummary(events){
 const result=new Map();
 for(const e of events){
  const location=String(e.map||"未確認地圖").trim()||"未確認地圖";
  for(const m of e.messages||[]){
   if(m.status!=="recorded"||!m.value||isCurrency(m.value))continue;
   const name=m.value.name,qty=m.value.qty;
   if(typeof name!=="string"||!name.trim()||!Number.isSafeInteger(qty)||qty<1)continue;
   if(!result.has(name))result.set(name,{name,qty:0,locations:new Set()});
   const row=result.get(name);row.qty+=qty;row.locations.add(location);
  }
 }
 return [...result.values()].map(r=>({...r,locations:[...r.locations].sort((a,b)=>a.localeCompare(b,"zh-Hant",{numeric:true}))}));
}
// Keep name and map as separate keys. Equal names aggregate exactly;
// unknown map stays a distinct bucket, not an inferred location.
function mapDistribution(events,spans=[],now=null){
 const maps=new Map();const get=(map,mode)=>{map=String(map||"未確認地圖");mode=mode==="live"?"live":mode==="file"?"file":"unknown";const k=JSON.stringify([map,mode]);if(!maps.has(k))maps.set(k,{map,mode,ms:0,hasTime:false,missingTime:false,groups:0,items:0,gold:0,unread:0,byItem:new Map()});return maps.get(k)};
 const validSpans=spans.filter(s=>s&&Number.isFinite(s.start)&&Number.isFinite(s.end??now)&&(s.end??now)>=s.start);
 for(const s of validSpans){const r=get(s.map,s.mode);r.ms+=(s.end??now)-s.start;r.hasTime=true}
 for(const e of events){const r=get(e.map,e.captureMode);r.groups++;if(!validSpans.some(s=>s.run===e.run&&s.map===e.map&&s.mode===e.captureMode&&Number.isFinite(e.start)&&e.start>=s.start-5&&e.start<=(s.end??now)+5))r.missingTime=true;for(const m of e.messages||[]){if(m.status!=="recorded"||!m.value){r.unread++;continue}if(isCurrency(m.value)){r.gold+=m.value.qty;continue}const {name,qty}=m.value;r.items+=qty;r.byItem.set(name,(r.byItem.get(name)||0)+qty)}}
 return Array.from(maps.values(),r=>{const ms=r.hasTime&&!r.missingTime?r.ms:null,h=ms>0?ms/3600000:null;return{map:r.map,mode:r.mode,durationMs:ms,groups:r.groups,items:r.items,gold:r.gold,unread:r.unread,itemsPerHour:h===null?null:r.items/h,goldPerHour:h===null?null:r.gold/h,distribution:Array.from(r.byItem,([name,qty])=>({name,qty,perHour:h===null?null:qty/h})).sort((a,b)=>b.qty-a.qty||a.name.localeCompare(b.name,"zh-Hant"))}})}
root.DaphneChest={VERSION,WIDTH,HEIGHT,LINE_W,LINE_H,decode,refs,poolRGBA,align,lineFrom,inspect,identify,bang,trapRGBA,parseReward,Tracker,pivot,likeness,samplingInterval,itemSummary,ocrDecision,mapDistribution};
})(globalThis);
