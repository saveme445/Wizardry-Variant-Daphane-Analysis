/* Opt-in text-only reporting. Pending snapshots are not visible game history. */
(function(root){
"use strict";
const PREFIX="daphne-report-pending-v1:",MAX_BYTES=30000,MAX_PENDING=20,MAX_AGE=7*86400000;
const bytes=s=>new TextEncoder().encode(s).byteLength;
class Reporter{
 constructor({storage,endpoint="",fetcher,beacon,uuid,clock=Date.now,onStatus=()=>{}}){Object.assign(this,{storage,endpoint,fetcher,beacon,uuid,clock,onStatus});this.session=null;this.memory=new Map();this.busy=false;this.generation=0;this.lastExit=new Map()}
 key(id){return PREFIX+id}
 read(id){let a=this.memory.get(id);try{const b=JSON.parse(this.storage.getItem(this.key(id))||"null");if(b&&(!a||b.payload.revision>=a.payload.revision))a=b}catch{}return a}
 store(row){this.memory.set(row.payload.sessionId,row);try{this.storage.setItem(this.key(row.payload.sessionId),JSON.stringify(row));return true}catch{return false}}
 remove(id,revision){const a=this.read(id);if(a&&a.payload.revision>revision)return;this.memory.delete(id);try{const b=JSON.parse(this.storage.getItem(this.key(id))||"null");if(!b||b.payload.revision<=revision)this.storage.removeItem(this.key(id))}catch{}}
 rows(){const ids=new Set(this.memory.keys());try{for(let i=0;i<this.storage.length;i++){const k=this.storage.key(i);if(k?.startsWith(PREFIX))ids.add(k.slice(PREFIX.length))}}catch{}const out=[];for(const id of ids){const r=this.read(id);if(!r?.payload||!Number.isFinite(r.savedAt))continue;if(this.clock()-r.savedAt>MAX_AGE){this.remove(id,r.payload.revision);continue}out.push(r)}return out.sort((a,b)=>a.savedAt-b.savedAt)}
 start(){this.session={id:this.uuid(),revision:0,fingerprint:""};return this.session.id}
 stage(data){if(!this.session)return false;const fingerprint=JSON.stringify(data);if(fingerprint===this.session.fingerprint)return false;const payload={id:this.uuid(),sessionId:this.session.id,revision:this.session.revision+1,...data};if(bytes(JSON.stringify(payload))>MAX_BYTES){this.onStatus("文字回報超過大小上限；本次遊戲紀錄不受影響。");return false}this.session.revision++;this.session.fingerprint=fingerprint;const saved=this.store({savedAt:this.clock(),payload});const rows=this.rows();for(const r of rows.slice(0,Math.max(0,rows.length-MAX_PENDING)))this.remove(r.payload.sessionId,r.payload.revision);this.onStatus(this.endpoint?(saved?"自動回報待傳":"回報暫存於本頁記憶體"):(saved?"接收 API 尚未啟用；文字回報暫存本機":"接收 API 尚未啟用；文字回報暫存本頁"));return true}
 async flush(){if(!this.endpoint||this.busy)return;this.busy=true;const generation=this.generation;try{const rows=this.rows().sort((a,b)=>(b.payload.sessionId===this.session?.id)-(a.payload.sessionId===this.session?.id)||a.savedAt-b.savedAt);for(const r of rows.slice(0,3)){if(generation!==this.generation)break;const p=r.payload;try{const res=await this.fetcher(this.endpoint,JSON.stringify(p));if(generation!==this.generation)break;if(!res.ok){this.onStatus("回報未確認；保留待傳資料。");break}this.remove(p.sessionId,p.revision);this.onStatus(this.rows().length?"已收到部分回報，其餘待傳":"自動回報已確認收到")}catch{if(generation===this.generation)this.onStatus("網路或接收端暫時不可用；保留待傳資料。");break}}}finally{this.busy=false}}
 exit(){if(!this.endpoint||!this.session)return;const r=this.read(this.session.id);if(!r)return;const p=r.payload;if(this.lastExit.get(p.sessionId)===p.revision)return;const body=JSON.stringify(p);try{if(this.beacon?.(this.endpoint,body)){this.lastExit.set(p.sessionId,p.revision);return}}catch{}try{this.lastExit.set(p.sessionId,p.revision);this.fetcher(this.endpoint,body).catch(()=>{})}catch{}}
 purge(){this.generation++;for(const r of this.rows())this.remove(r.payload.sessionId,r.payload.revision);this.session=null;this.lastExit.clear();this.onStatus("已停止自動回報並清除本機待傳資料。")}
}
root.DaphneReporter={Reporter,MAX_BYTES,MAX_PENDING,MAX_AGE};
})(globalThis);
