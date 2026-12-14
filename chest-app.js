/* v0.4 chest-only client */
"use strict";
const C=DaphneChest,$=id=>document.getElementById(id),LEGACYKEY="daphne-chest-v04",ARCHIVEKEY="daphne-archives-v045",build=C.VERSION,video=$("video");
let stream=null,pending=null,epoch=0,mode=null,url=null,handle=null,lastMedia=-1,lastProbe=0,lastFrame=0,lastUi=0,frameLayout=null,worker=null,busy=false,queue=[],session=null,runNumber=1;
let recovering=false,recoveryCancel=false;
let boostUntil=0,lastCallback=0,lastBurst=0,lastBurstFrame=0,callbackCount=0,hiddenFrames=0,fallbackFrames=0,trackFPS=0;let stats={burstFrames:0,burstGaps:0,burstMaxGap:0,frames:0,gaps:0,maxgap:0,ms:0,trap:0,known:0,complete:0,partial:0,other:0,queued:0,dropped:0,ocr:0};
let probeFrame=null,frameReader=null,processorTrack=null,processorGeneration=0,processorFirst=null,processorFrames=0,processorLast=0;let testCapture=null,testSessions=[],routeSpans=[],activeSpan=null;let localLog=[],pageCounts=Object.create(null);let updateTimer=null,recordingURL=null,recordingInfo=null;const sid=crypto.randomUUID().slice(0,8);
function readLog(){return localLog}
function diag(code,detail=""){pageCounts[code]=(pageCounts[code]||0)+1;const a=readLog();a.push({id:crypto.randomUUID(),session:sid,build,at:new Date().toISOString(),code,detail});localLog=a.slice(-500);$("diag").textContent=localLog.slice(-8).map(e=>e.at.slice(11,19)+" "+e.code+" "+e.detail).join("\n")}
const UNKNOWN_MAP="未確認地圖";
function normalizeMap(s){const t=String(s||"").trim().replace(/[\u0000-\u001f\u007f]/g,"").slice(0,80);return t||UNKNOWN_MAP}
function setMap(s,source){tracker.map=normalizeMap(s);tracker.mapSource=tracker.map===UNKNOWN_MAP?"unknown":source||"manual";$("map").value=tracker.map===UNKNOWN_MAP?"":tracker.map}
let saved={events:[],run:1,map:UNKNOWN_MAP};
runNumber=Math.max(1,Number(saved.run)||1);$("map").value="";function runId(){return "R"+String(runNumber).padStart(3,"0")}
const tracker=new C.Tracker({run:runId(),map:UNKNOWN_MAP,onChange:()=>scheduleUpdate(),onOCR:job=>enqueue(job),onLog:diag});
tracker.events=saved.events;for(const e of tracker.events){if(e.status==="open")e.status="interrupted";for(const m of e.messages||[]){m.best=null;if(["ocr_pending","partial","candidate"].includes(m.status))m.status="unread"}}
tracker.seq=Math.max(0,...tracker.events.map(e=>Number(e.id.slice(1))||0));tracker.messageSeq=Math.max(0,...tracker.events.flatMap(e=>e.messages.map(m=>Number(m.id.slice(1))||0)));
function serial(){return tracker.events.map(e=>({...e,messages:e.messages.map(({best,...m})=>m)}))}
function persist(){ /* Working session is memory-only. */ if(reportCapture)stageReport() }
function scheduleUpdate(){
 if(updateTimer!==null)return;
 updateTimer=setTimeout(()=>{updateTimer=null;persist();render()},200);
}
function flushUpdate(){if(updateTimer!==null){clearTimeout(updateTimer);updateTimer=null}persist();render()}
let recordDirectory=null,recordSaving=false,workspaceId=crypto.randomUUID(),reportStartIndex=0,reportBaseline={},reportCapture=false;
const CONSENT="daphne-auto-report-consent-v1",INTERVAL="daphne-auto-report-interval-v1";
let reportTimer=null;
function reportPeriod(){const n=Number($("reportInterval").value);return [10,60,180].includes(n)?n:180}
function resetReportTimer(){if(reportTimer!==null)clearInterval(reportTimer);reportTimer=setInterval(()=>{if($("autoReport").checked&&(reportCapture||reporter.session)){stageReport();reporter.flush()}},reportPeriod()*1000)}
try{const n=localStorage.getItem(INTERVAL);if(["10","60","180"].includes(n))$("reportInterval").value=n}catch{}
$("reportInterval").onchange=()=>{try{localStorage.setItem(INTERVAL,String(reportPeriod()))}catch{}resetReportTimer()};
const reportStorage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k),key:i=>localStorage.key(i),get length(){return localStorage.length}};
const reporter=new DaphneReporter.Reporter({storage:reportStorage,endpoint:globalThis.DAPHNE_REPORT_URL||"",uuid:()=>crypto.randomUUID(),fetcher:async(url,body)=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{return await fetch(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body,credentials:"omit",cache:"no-store",redirect:"error",keepalive:true,signal:controller.signal})}finally{clearTimeout(timer)}},beacon:(url,body)=>navigator.sendBeacon?.(url,body),onStatus:s=>{$("reportStatus").textContent=s}});
try{$("autoReport").checked=localStorage.getItem(CONSENT)==="yes"}catch{}
function consentStatus(){if(!$("autoReport").checked){$("reportStatus").textContent="未啟用自動回報；不會傳送遊戲資料。";return}if(!reporter.endpoint)$("reportStatus").textContent="接收 API 尚未啟用；同意的文字回報會在本機暫存。";else $("reportStatus").textContent="開始擷取時自動回報。"}
$("autoReport").onchange=()=>{try{localStorage.setItem(CONSENT,$("autoReport").checked?"yes":"no")}catch{}if(!$("autoReport").checked){reportCapture=false;reporter.purge()}else{consentStatus();if(mode==="live"){beginAutoReport();reporter.flush()}}};
window.addEventListener("storage",e=>{if(e.key!==CONSENT)return;$("autoReport").checked=e.newValue==="yes";if(!$("autoReport").checked){reportCapture=false;reporter.purge()}else consentStatus()});
function beginAutoReport(){if(!$("autoReport").checked)return;reportStartIndex=tracker.events.length;reportBaseline={...pageCounts};reportCapture=true;reporter.start();stageReport();reporter.flush();resetReportTimer()}
function stageReport(){if(!reportCapture||!$("autoReport").checked)return;const live=tracker.events.slice(reportStartIndex).filter(e=>e.captureMode==="live"),p=C.pivot(live);const items=C.itemSummary(live).map(x=>({name:x.name,qty:x.qty,locations:x.locations}));const counts={chests:p.rows.length,items:Object.values(p.totals).reduce((a,b)=>a+b,0),unread:p.rows.reduce((a,b)=>a+b.unknown,0),gold:p.gold};const diagnostics=Object.fromEntries(Object.entries(pageCounts).map(([k,v])=>[k,v-(reportBaseline[k]||0)]).filter(([k,v])=>v>0&&/^[a-z_]{1,40}$/.test(k)));reporter.stage({version:build,counts,items,diagnostics})}
function finishAutoReport(){if(!reportCapture)return;stageReport();reporter.flush();if(!busy&&!queue.length)reportCapture=false}
function exitReport(){if(!$("autoReport").checked)return;stageReport();reporter.exit()}
$("clearPendingReports").onclick=()=>{if(confirm("停止自動回報，並清除尚未送達的本機文字回報？已送達的資料不受影響。")){$("autoReport").checked=false;$("autoReport").onchange()}};
reporter.rows();consentStatus();
$("recordFolder").onclick=async()=>{if(locked())return;
 if(!window.showDirectoryPicker){$("recordLocation").textContent="此瀏覽器不支援直接選擇資料夾；請在瀏覽器設定開啟下載前詢問保存位置。錄影仍可下載。";return}
 try{recordDirectory=await window.showDirectoryPicker({id:"daphne-recordings",mode:"readwrite",startIn:"videos"});$("recordLocation").textContent="本次頁面錄影資料夾："+recordDirectory.name}catch(e){if(e.name!=="AbortError")$("recordLocation").textContent="無法選擇資料夾；可使用下載功能。"}
};
const recorder=new DaphneRecorder.LocalTestRecorder({
 onState:s=>{$("recordState").textContent=s;updateButtons()},
 onLog:diag,
 onFile:async(blob,info)=>{
  if(recordingURL)URL.revokeObjectURL(recordingURL);
  recordingInfo=info;const matching=testSessions.find(x=>x.base===info.base);if(matching){matching.recording={...info};(matching.recordings??=[]).push({...info})}recordingURL=URL.createObjectURL(blob);
  const a=$("recordDownload");a.href=recordingURL;a.download=info.filename;a.hidden=false;
  recordSaving=true;updateButtons();
   try{if(recordDirectory){const file=await recordDirectory.getFileHandle(info.filename,{create:true});const out=await file.createWritable();try{await out.write(blob);await out.close()}catch(e){await out.abort().catch(()=>{});throw e}$("recordLocation").textContent="已保存第 "+info.segment+" 段："+recordDirectory.name+"/"+info.filename;return true}else{a.click();$("recordLocation").textContent="已請求下載："+info.filename+"；亦可再次手動下載。";return true}}catch{$("recordLocation").textContent="指定資料夾保存失敗；請按下載最後一段錄影。";return false}finally{recordSaving=false;updateButtons()}
 }
});
try{$("recordOpt").checked=localStorage.getItem("daphne-test-record-opt")==="yes"}catch{}
$("recordOpt").onchange=()=>{try{localStorage.setItem("daphne-test-record-opt",$("recordOpt").checked?"yes":"no")}catch{};if(!$("recordOpt").checked&&recorder.job)recorder.stop("normal")};

function locked(){return !!(mode||pending||stream||busy||queue.length||recorder.job||recordSaving||recovering)}
function updateButtons(){for(const id of ["reset","saveClear","archiveLoad","archiveDelete","export","capture","replay"])$(id).disabled=locked();$("stop").disabled=!mode&&!pending&&!stream&&!recorder.job;$("recordFolder").disabled=locked();$("newRun").disabled=!!pending||busy||queue.length>0||recordSaving||recovering||!!tracker.current;$("retryUnread").disabled=locked()||!tracker.events.some(e=>e.messages.some(m=>m.status==="unread"&&m.ocrEvidence?.length));$("cancelRetry").disabled=!recovering}
$("retryUnread").onclick=async()=>{if(locked())return;const jobs=tracker.events.flatMap(e=>e.messages).filter(m=>m.status==="unread"&&m.ocrEvidence?.length);if(!jobs.length)return;
 recovering=true;recoveryCancel=false;updateButtons();let engine,done=0,proposed=0;try{$("retryStatus").textContent="初始化本機 PP-OCRv6 與繁體轉換…";engine=await DaphneRecovery.load();for(const m of jobs){if(recoveryCancel)break;const r=await DaphneRecovery.retry(m.ocrEvidence,engine);if(m.status==="unread"){m.recovery={...r,engine:"PP-OCRv6-small",at:new Date().toISOString()};if(r.proposal)proposed++}done++;$("retryStatus").textContent="重讀 "+done+"/"+jobs.length+" 筆；"+proposed+" 筆一致候選（未入帳）";render();await new Promise(r=>setTimeout(r,0))}$("retryStatus").textContent=(recoveryCancel?"已停止：":"重讀完成：")+done+"/"+jobs.length+" 筆；"+proposed+" 筆一致候選。請在辨識明細核對原始圖後確認。"}catch(e){$("retryStatus").textContent="重讀失敗："+String(e.message||e).slice(0,150)}finally{try{await engine?.close()}catch{}recovering=false;flushUpdate()}};
$("cancelRetry").onclick=()=>{recoveryCancel=true;$("retryStatus").textContent="目前辨識完成後停止"};
function snapshot(){return {schema:"daphne-chest-v045",version:build,workspaceId,events:serial(),run:runNumber,map:tracker.map,mapSource:tracker.mapSource,routeSpans:routeSpans.map(x=>({...x})),mapStatistics:C.mapDistribution(tracker.events,routeSpans)}}
function testExport(){return {...snapshot(),validation:{schema:"daphne-live-validation-v1",exportedAt:new Date().toISOString(),browser:/Edg\//.test(navigator.userAgent)?"Edge":/Firefox\//.test(navigator.userAgent)?"Firefox":/Chrome\//.test(navigator.userAgent)?"Chrome":/Safari\//.test(navigator.userAgent)?"Safari":"Other",captures:testSessions.map(x=>({...x})),diagnosticCounts:{...pageCounts}}}}
function downloadJSON(data,name){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function clearWorking(){
 pageState.clear();
 if(reportCapture)finishAutoReport();reportCapture=false;
 if(updateTimer!==null){clearTimeout(updateTimer);updateTimer=null}
 tracker.events=[];tracker.current=null;tracker.message=null;tracker.seq=0;tracker.messageSeq=0;tracker.lastAt=0;tracker.lastReward=-Infinity;tracker.trapAt=-Infinity;tracker.trapOn=false;tracker.pendingGap=false;runNumber=1;tracker.run=runId();setMap("", "unknown");tracker.captureMode="unknown";session=null;testCapture=null;testSessions=[];routeSpans=[];activeSpan=null;recordingInfo=null;workspaceId=crypto.randomUUID();localLog=[];pageCounts=Object.create(null);$("diag").textContent="";$("heartbeat").textContent="";$("captureStatus").textContent="尚未擷取";$("captureState").textContent="";$("reportStatus").textContent="";$("runFilter").value=runId();flushUpdate();$("runFilter").value=runId();render();consentStatus()
}
function archives(){const raw=localStorage.getItem(ARCHIVEKEY);if(!raw)return [];const a=JSON.parse(raw);if(!Array.isArray(a))throw Error("invalid archive");return a}
function refreshArchives(){try{const a=archives(),prev=$("archiveList").value;$("archiveList").replaceChildren(new Option("選擇紀錄",""),...a.map(x=>new Option(new Date(x.savedAt).toLocaleString()+"｜"+x.data.events.length+" 箱",x.id)));if(a.some(x=>x.id===prev))$("archiveList").value=prev;$("legacyExport").hidden=!localStorage.getItem(LEGACYKEY)}catch{$("archiveStatus").textContent="無法讀取本機歷史；原資料未刪除。"}}
function selectedArchive(){return archives().find(x=>x.id===$("archiveList").value)}
$("reset").onclick=()=>{if(locked()||!confirm("清空本次紀錄？已保存歷史及下載檔案不受影響。"))return;clearWorking();$("archiveStatus").textContent="本次紀錄已清空。"};
$("saveClear").onclick=()=>{if(locked())return;if(!tracker.events.length&&!routeSpans.length){$("archiveStatus").textContent="尚無可保存紀錄。";return}try{const a=archives();const x={id:crypto.randomUUID(),savedAt:new Date().toISOString(),data:snapshot()};a.unshift(x);localStorage.setItem(ARCHIVEKEY,JSON.stringify(a));clearWorking();refreshArchives();$("archiveStatus").textContent="已保存至本機歷史並清空本次紀錄。"}catch{$("archiveStatus").textContent="保存失敗，本次紀錄仍保留；請匯出 JSON。"}};
$("archiveLoad").onclick=()=>{if(locked())return;try{const x=selectedArchive();if(!x)return;if((tracker.events.length||routeSpans.length)&&!confirm("載入歷史會取代尚未保存的本次紀錄，確定？"))return;clearWorking();workspaceId=x.data.workspaceId||x.id;tracker.events=x.data.events;routeSpans=Array.isArray(x.data.routeSpans)?x.data.routeSpans.filter(s=>s&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.end>=s.start):[];runNumber=Math.max(1,Number(x.data.run)||1);tracker.run=runId();setMap(x.data.map,x.data.mapSource||"legacy-unverified");tracker.seq=Math.max(0,...tracker.events.map(e=>Number(e.id.slice(1))||0));tracker.messageSeq=Math.max(0,...tracker.events.flatMap(e=>e.messages.map(m=>Number(m.id.slice(1))||0)));$("runFilter").value="";render();$("archiveStatus").textContent="已載入選定的本機紀錄。"}catch{$("archiveStatus").textContent="載入失敗。"}};
$("archiveExport").onclick=()=>{try{const x=selectedArchive();if(x)downloadJSON(x.data,"daphne-"+x.id+".json")}catch{$("archiveStatus").textContent="匯出失敗。"}};
$("archiveDelete").onclick=()=>{if(locked())return;try{const x=selectedArchive();if(x&&confirm("刪除這一筆已保存的本機歷史？")){localStorage.setItem(ARCHIVEKEY,JSON.stringify(archives().filter(a=>a.id!==x.id)));refreshArchives()}}catch{$("archiveStatus").textContent="刪除失敗。"}};
$("legacyExport").onclick=()=>{try{const raw=localStorage.getItem(LEGACYKEY);if(raw)downloadJSON(JSON.parse(raw),"daphne-legacy.json")}catch{$("archiveStatus").textContent="舊版資料匯出失敗；原資料未刪除。"}};
// Pagination is presentation-only; totals and exports always use all data.
const pageState=new Map(),PAGE_SIZE=10;
function pageWindow(total,index,size=PAGE_SIZE){const pages=Math.max(1,Math.ceil(total/size)),page=Math.min(pages-1,Math.max(0,index));return{page,pages,start:page*size,end:Math.min(total,(page+1)*size)}}
function pageRows(id,rows){const w=pageWindow(rows.length,pageState.get(id)||0);pageState.set(id,w.page);$(id+"Page").textContent=(w.page+1)+" / "+w.pages+" 頁｜"+rows.length+" 筆";$(id+"Prev").disabled=w.page===0;$(id+"Next").disabled=w.page===w.pages-1;return rows.slice(w.start,w.end)}
for(const id of ["table","itemSummary","mapSummary","mapItems","messages"]){$(id+"Prev").onclick=()=>{pageState.set(id,(pageState.get(id)||0)-1);render()};$(id+"Next").onclick=()=>{pageState.set(id,(pageState.get(id)||0)+1);render()}}
function cell(tr,v,tag="td"){const td=document.createElement(tag);td.textContent=v;tr.append(td);return td}
function shortId(id){return String(Number(String(id).slice(1))||id)}
function renderDistribution(rows){const t=$("mapSummary");t.replaceChildren();const head=document.createElement("tr");for(const x of ["刷裝區域","來源","擷取時間","物品/小時","金幣/小時","未確認"])cell(head,x,"th");t.append(head);
 const fmt=n=>n===null?"—":n.toLocaleString("zh-TW",{maximumFractionDigits:1});const d=$("mapItems");d.replaceChildren();const dh=document.createElement("tr");for(const x of ["刷裝區域","來源","物品","數量","每小時"])cell(dh,x,"th");d.append(dh);
 const modeLabel=r=>r.mode==="live"?"實機":r.mode==="file"?"影片":"未知";
 for(const r of pageRows("mapSummary",rows)){const tr=document.createElement("tr");for(const x of [r.map,modeLabel(r),r.durationMs===null?"—":fmt(r.durationMs/60000)+" 分",fmt(r.itemsPerHour),fmt(r.goldPerHour),r.unread])cell(tr,x);t.append(tr)}
 const entries=rows.flatMap(r=>r.distribution.map(i=>({r,i})));for(const {r,i} of pageRows("mapItems",entries)){const rr=document.createElement("tr");for(const x of [r.map,modeLabel(r),i.name,i.qty,fmt(i.perHour)])cell(rr,x);d.append(rr)}}
function render(){
 const selected=$("runFilter").value||runId(),runs=[...new Set([runId(),...tracker.events.map(e=>e.run)])].sort();
 $("runFilter").replaceChildren(new Option("全部旅途","all"),...runs.map(r=>new Option(shortId(r),r)));$("runFilter").value=selected==="all"||runs.includes(selected)?selected:runId();
 const es=tracker.events.filter(e=>$("runFilter").value==="all"||e.run===$("runFilter").value),p=C.pivot(es);
 $("chestCount").textContent=p.rows.length;$("itemCount").textContent=Object.values(p.totals).reduce((a,b)=>a+b,0);$("pendingCount").textContent=p.rows.reduce((a,b)=>a+b.unknown,0);$("goldCount").textContent=p.gold;
 $("runLabel").textContent="旅途 "+shortId(runId())+"｜"+tracker.map+(tracker.mapSource==="manual"?"（玩家填寫）":tracker.mapSource==="legacy-unverified"?"（舊紀錄未驗證）":"");
 const table=$("table");table.replaceChildren();const head=document.createElement("tr");for(const x of ["地圖","箱","趟","物品"])cell(head,x,"th");table.append(head);
 for(const e of pageRows("table",p.rows)){
  const tr=document.createElement("tr");tr.title=(e.captureMode==="file"?"離線影片":e.captureMode==="live"?"實機":"未知")+"｜"+e.source+"｜"+e.status;
  for(const v of [e.map,shortId(e.id),shortId(e.run)])cell(tr,v);
  const loot=cell(tr,"");for(const [name,qty] of Object.entries(e.items)){const item=document.createElement("div");item.className="loot-line";const n=document.createElement("span"),q=document.createElement("span");n.textContent=name;q.textContent="×"+qty;item.append(n,q);loot.append(item)}
  if(e.gold){const item=document.createElement("div");item.className="loot-line";item.textContent="金幣 "+e.gold;loot.append(item)}
  if(e.unknown||(!e.gold&&!Object.keys(e.items).length)){const note=document.createElement("small");note.textContent=e.unknown?"未讀 "+e.unknown+" 筆":"尚無已辨識物品";loot.append(note)}table.append(tr)
 }
 if(!p.rows.length){const row=document.createElement("tr"),td=cell(row,"尚無寶箱紀錄");td.colSpan=4;table.append(row)}
 const sum=$("itemSummary");sum.replaceChildren();const sh=document.createElement("tr");for(const x of ["物品","數目","出現地點"])cell(sh,x,"th");sum.append(sh);
 const aggregate=C.itemSummary(es);for(const item of pageRows("itemSummary",aggregate)){const tr=document.createElement("tr");cell(tr,item.name);cell(tr,item.qty);cell(tr,item.locations.join("、"));sum.append(tr)}
 if(!aggregate.length){const tr=document.createElement("tr"),td=cell(tr,"尚無已辨識物品");td.colSpan=3;sum.append(tr)}
 const spans=routeSpans.filter(r=>$("runFilter").value==="all"||r.run===$("runFilter").value).map(r=>r===activeSpan?{...r,end:spanClock()}:r);renderDistribution(C.mapDistribution(es,spans));
 const modes=new Set(es.map(e=>e.captureMode));$("summaryScope").textContent=($("runFilter").value==="all"?"全部旅途":"旅途 "+shortId($("runFilter").value))+"｜"+aggregate.length+" 種物品｜僅已辨識數量"+(modes.has("file")?"｜包含離線影片紀錄":"");
 const list=$("messages");if($("details").open){list.replaceChildren();for(const {e,m} of pageRows("messages",es.flatMap(e=>e.messages.map(m=>({e,m}))))){
 const row=document.createElement("div");row.className="message";const txt=document.createElement("span");txt.textContent="箱 "+shortId(e.id)+" · "+(m.status==="recorded"?m.value.name+" ×"+m.value.qty+" ["+(m.value.method==="manual-recovery"?"重讀後確認":m.value.method==="manual"?"舊版修正":["template","game-template"].includes(m.value.method)?"跨影格模板比對":"跨影格 OCR")+"]":m.status==="ocr_pending"?"OCR 處理中":m.status==="partial"||m.status==="candidate"?"訊息顯示中":"未完整辨識"+(m.raw?"："+m.raw:""));row.append(txt);if(m.status!=="recorded"&&(m.reviewCandidates?.length||m.reviewCandidate||m.ocrAttempts?.length)){const evidence=document.createElement("small");const candidates=m.reviewCandidates||[m.reviewCandidate].filter(Boolean);evidence.textContent=[...candidates.map(x=>x.name+" ×"+x.qty),...(m.ocrAttempts||[]).map(x=>(x.nameRaw||x.text||"")+" "+(x.qtyRaw||"")+" ("+Math.round(x.conf)+"%)")].filter(Boolean).join("｜");row.append(evidence)}
 if(m.status==="unread"&&m.ocrEvidence?.length){const d=document.createElement("details"),label=document.createElement("summary");label.textContent="原始文字裁切與重讀候選";d.append(label);for(const shot of m.ocrEvidence.slice(0,2)){for(const field of ["name","qty"]){if(!DaphneRecovery.imageData(shot[field]))continue;const im=document.createElement("img");im.src=shot[field];im.alt=field==="name"?"名稱裁切":"數量裁切";im.className="retryCrop";d.append(im)}}if(m.recovery){const p=document.createElement("p");p.textContent=m.recovery.candidates.map(v=>v.name+" ×"+v.qty+"｜"+v.observations+" 次").join("；")||"尚無有效候選";d.append(p);if(m.recovery.proposal){const b=document.createElement("button");b.type="button";b.textContent="確認候選："+m.recovery.proposal.name+" ×"+m.recovery.proposal.qty;b.disabled=locked();b.onclick=()=>{if(locked()||!confirm("已核對原始裁切，確定將此候選計入原地圖？"))return;tracker.acceptRecovery(m.id);flushUpdate()};d.append(b)}}row.append(d)}
 list.append(row)
 }
 } $("queue").textContent=queue.length+(busy?1:0);updateButtons();
}
$("details").addEventListener("toggle",render);
function summary(){if(!session||!stats.frames)return;const s=stats;diag("chest_summary","frames="+s.frames+" gaps="+s.gaps+" maxgap="+Math.min(999999,Math.round(s.maxgap))+" ms="+Math.min(999999,Math.round(s.ms))+" trap="+s.trap+" known="+s.known+" complete="+s.complete+" partial="+s.partial+" other="+s.other+" queued="+s.queued+" dropped="+s.dropped+" ocr="+s.ocr);diag("burst_summary","frames="+s.burstFrames+" gaps="+s.burstGaps+" maxgap="+Math.min(999999,Math.round(s.burstMaxGap)));diag("capture_health","callbacks="+callbackCount+" hidden="+hiddenFrames+" fallback="+fallbackFrames+" trackfps="+trackFPS)}
function spanClock(){return mode==="file"?session.base+Math.max(0,video.currentTime||0)*1000:session.base+Math.max(0,performance.now()-session.perf)}
function closeSpan(){if(activeSpan){activeSpan.end=Math.max(activeSpan.start,spanClock());activeSpan=null}}
function openSpan(){if(!session||!mode)return;activeSpan={run:runId(),map:tracker.map,mapSource:tracker.mapSource,mode,start:spanClock(),end:null};routeSpans.push(activeSpan)}
function startSession(){session={at:new Date().toISOString(),startChest:tracker.events.length,base:Math.max(Date.now(),tracker.lastAt+1),perf:performance.now()};tracker.captureMode=mode;stats={burstFrames:0,burstGaps:0,burstMaxGap:0,frames:0,gaps:0,maxgap:0,ms:0,trap:0,known:0,complete:0,partial:0,other:0,queued:0,dropped:0,ocr:0};processorFrames=0;lastMedia=-1;lastProbe=0;lastFrame=0;frameLayout=null;boostUntil=0;lastCallback=0;lastBurst=0;lastBurstFrame=0;callbackCount=0;hiddenFrames=0;fallbackFrames=0;trackFPS=Math.round(stream?.getVideoTracks()[0]?.getSettings().frameRate||0);testCapture={base:session.base,startedAt:session.at,mode,width:video.videoWidth,height:video.videoHeight,trackFPS,firstEventIndex:session.startChest,framePath:"video-callback",recordingEnabled:mode==="live"&&$("recordOpt").checked};testSessions.push(testCapture);openSpan();diag("session_start","");diag("capture_size",video.videoWidth+"x"+video.videoHeight)}
function updateStatus(o){if($("heartbeat").closest("details").open)$("heartbeat").textContent=video.videoWidth+" × "+video.videoHeight+"｜"+stats.frames+" 張｜"+(o.kind==="trap"?"解除陷阱":o.kind==="known"||o.kind==="complete"?"完整物品訊息":o.kind==="partial"?"文字顯示中":"等待寶箱")+"｜"+(C.samplingInterval(performance.now(),boostUntil,!!tracker.current)===30?"高速擷取":"一般擷取")+"｜高速影格 "+stats.burstFrames+"｜處理 "+Math.round(stats.ms)+" ms（最大）";$("captureState").textContent=tracker.current?"箱 "+shortId(tracker.current.id)+" 開箱中":"等待下一個寶箱"}
function frameCrop(v,x,y,w,h,scale=2){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(v.videoWidth*w*scale));c.height=Math.max(1,Math.round(v.videoHeight*h*scale));c.getContext("2d").drawImage(v,v.videoWidth*x,v.videoHeight*y,v.videoWidth*w,v.videoHeight*h,0,0,c.width,c.height);return c}
function titleTextOK(s){const x=String(s).normalize("NFKC").toLowerCase().replace(/[^a-z]/g,"");return /wizardryvariants?daphn[ea]/.test(x)||/wizardry[a-z]{0,18}daphne/.test(x)}
async function waitFrame(v,token){for(let i=0;i<80;i++){if(token!==epoch)throw Error("cancelled");if(v.videoWidth&&v.readyState>=2)return;await new Promise(r=>setTimeout(r,100))}throw Error("no_frame")}
async function verifyVisual(v,token){
 if(!globalThis.Tesseract)throw Error("ocr_unavailable");
 let w=null;
 const check=()=>{if(token!==epoch)throw Error("cancelled")};
 try{
  $("captureStatus").textContent="正在本機辨識遊戲標題列…";
  w=await Tesseract.createWorker("eng",1);check();
  await w.setParameters({tessedit_pageseg_mode:"7"});
  for(const hh of [.028,.04,.022]){
   check();const r=await w.recognize(frameCrop(v,0,0,.25,hh,4));check();if(titleTextOK(r.data.text))return "titlebar";
  }
  $("captureStatus").textContent="正在辨識登入標誌…";
  await w.setParameters({tessedit_pageseg_mode:"11"});
  const r=await w.recognize(frameCrop(v,.28,.13,.44,.46,2));check();if(titleTextOK(r.data.text))return "logo";
  $("captureStatus").textContent="遊戲標題未確認，請保持遊戲視窗標題列可見；不需要打開地圖。";
  return null;
 }finally{if(w)try{await w.terminate()}catch{}}
}

const roi=document.createElement("canvas");roi.width=620;roi.height=46;const rc=roi.getContext("2d",{willReadFrequently:true});
const trap=document.createElement("canvas");trap.width=102;trap.height=21;const tc=trap.getContext("2d",{willReadFrequently:true});
function Y(y,m){return m===1?(y-29)/893:y/922}
function imageSource(){return probeFrame||video}
function imageWidth(){return probeFrame?.displayWidth||video.videoWidth}
function imageHeight(){return probeFrame?.displayHeight||video.videoHeight}
function drawRegion(ctx,x,y,w,h,m){const vw=imageWidth(),vh=imageHeight();ctx.drawImage(imageSource(),x/1588*vw,Y(y,m)*vh,w/1588*vw,(Y(y+h,m)-Y(y,m))*vh,0,0,ctx.canvas.width,ctx.canvas.height)}
function readReward(m){drawRegion(rc,590,737,620,46,m);return C.inspect(C.poolRGBA(rc.getImageData(0,0,620,46).data,620,46))}
function snap(o,m){const x=590+2*o.x-4,y=737+2*o.y-5,w=Math.max(80,Math.min(610,2*o.width+16)),h=30;const c=document.createElement("canvas");c.width=w*3+24;c.height=h*3+24;const cx=c.getContext("2d",{willReadFrequently:true});cx.fillStyle="#fff";cx.fillRect(0,0,c.width,c.height);cx.drawImage(imageSource(),x/1588*imageWidth(),Y(y,m)*imageHeight(),w/1588*imageWidth(),(Y(y+h,m)-Y(y,m))*imageHeight(),12,12,w*3,h*3);const d=cx.getImageData(12,12,w*3,h*3);for(let i=0;i<d.data.length;i+=4){const g=.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2],p=255-g;d.data[i]=d.data[i+1]=d.data[i+2]=p}cx.putImageData(d,12,12);return c}
const visionCanvas=document.createElement("canvas");visionCanvas.width=DaphneRewardVision.W;visionCanvas.height=DaphneRewardVision.H;const vc=visionCanvas.getContext("2d",{willReadFrequently:true});
// Grammar uses canonical pixels; OCR retains native resolution when available.
// Snapshot callbacks execute synchronously while the selected VideoFrame is valid.
function nativeRect(x,y,w,h,layout,iw,ih){const sx=iw/1602,sy=ih/(layout===1?903:932);return{x:(590+x)*sx,y:((layout===1?711:740)+y)*sy,w:w*sx,h:h*sy,sx,sy}}
function visionPart(gray,x,y,w,h,layout){
 const src=document.createElement("canvas"),r=nativeRect(x,y,w,h,layout,imageWidth(),imageHeight()),native=r.sx>=1.15&&r.sy>=1.15&&r.w>0&&r.h>0;
 src.width=native?Math.ceil(r.w):w;src.height=native?Math.ceil(r.h):h;const c=src.getContext("2d",{willReadFrequently:true});
 if(native){c.drawImage(imageSource(),r.x,r.y,r.w,r.h,0,0,src.width,src.height);const d=c.getImageData(0,0,src.width,src.height);for(let i=0;i<d.data.length;i+=4){const v=255-Math.round(.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2]);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}c.putImageData(d,0,0)}
 else{const d=c.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=4*(j*w+i),v=255-gray[(y+j)*DaphneRewardVision.W+x+i];d.data[p]=d.data[p+1]=d.data[p+2]=v;d.data[p+3]=255}c.putImageData(d,0,0)}
 const scale=native?Math.max(1,Math.min(4,Math.ceil(80/src.height))):4;const out=document.createElement("canvas");out.width=src.width*scale+32;out.height=src.height*scale+32;const ctx=out.getContext("2d",{willReadFrequently:true});ctx.fillStyle="#fff";ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(src,16,16,src.width*scale,src.height*scale);return out
}
// Save at most two cropped snapshots for unresolved OCR jobs. No full game frames,
// no automatic transmission. Preserve evidence for a future local re-read.
function retainOCREvidence(job){const shots=(job.snapshots?.length?job.snapshots:[job.snapshot]).filter(Boolean).slice(0,2);const encode=c=>{if(!c||typeof c.toDataURL!=="function"||c.width*c.height>1000000)return null;const p=c.toDataURL("image/png");return p.length<=180000?p:null};
 return shots.flatMap((s,i)=>{try{const name=encode(s.name),qty=encode(s.qty);return name?[{frame:i,name,qty,digits:s.digits??null,qtyHint:s.qtyHint??null,nameLength:s.nameLength??null,implicit:!!s.implicit,comma:!!s.comma}]:[]}catch{return[]}})}
function readVision(m){const V=globalThis.DaphneRewardVision;if(!V)return{kind:"other",score:-1};const y=m===1?(740-29)/903:740/932,h=m===1?48/903:48/932;vc.drawImage(imageSource(),590/1602*imageWidth(),y*imageHeight(),V.W/1602*imageWidth(),h*imageHeight(),0,0,V.W,V.H);const rgba=vc.getImageData(0,0,V.W,V.H).data,g=new Uint8Array(V.W*V.H);for(let i=0,j=0;i<rgba.length;i+=4,j++)g[j]=Math.round(.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2]);let o=V.inspect(g);if(o.reviewOnly||o.wrapCandidate){const dy=m===1?24/903:24/932;vc.drawImage(imageSource(),590/1602*imageWidth(),(y+dy)*imageHeight(),V.W/1602*imageWidth(),h*imageHeight(),0,0,V.W,V.H);const pixels=vc.getImageData(0,0,V.W,V.H).data,next=new Uint8Array(V.W*V.H);for(let i=0,j=0;i<pixels.length;i+=4,j++)next[j]=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);o=V.confirmWrapped(o,next)}if(o.kind==="complete"&&o.parts){const p=o.parts;o.snapshot=()=>({name:visionPart(g,p.nameX,p.y,p.nameW,p.h,m),qty:p.implicit?null:visionPart(g,p.qtyX,p.y,p.qtyW,p.h,m),digits:p.digits??p.qtyW/10,nameLength:o.nameHint==="金幣"?2:p.nameW/19,implicit:!!p.implicit,comma:!!p.comma,qtyHint:o.qtyHint??null,hint:o.nameHint})}return o}
function inspect(){
 let m=frameLayout??0,n=readVision(m);if(n.kind==="other"){const alt=1-m,a=readVision(alt);if(a.kind!=="other"){n=a;m=alt}}
 if(n.kind!=="other"){frameLayout=m;return n}
 let o=readReward(m);if(o.score<.77){const alt=1-m,a=readReward(alt);if(a.score>o.score){o=a;m=alt}}
 if(o.kind!=="other"){frameLayout=m;if(o.kind==="complete")o.snapshot=()=>snap(o,m);return o}
 for(const layout of [m,1-m]){drawRegion(tc,540,45,510,105,layout);if(C.trapRGBA(tc.getImageData(0,0,102,21).data))return {kind:"trap"}}
 return {kind:"other"}
}
function probe(mediaTime){
 if(!mode||(!probeFrame&&(video.readyState<2||!video.videoWidth||video.seeking))||stream?.getVideoTracks()[0]?.muted)return;
 const now=performance.now(),media=Number.isFinite(mediaTime)?mediaTime:video.currentTime,burst=C.samplingInterval(now,boostUntil,!!tracker.current)===30;
 if(now-lastProbe<C.samplingInterval(now,boostUntil,!!tracker.current)||media<=lastMedia+0.001)return;
 lastProbe=now;lastMedia=media;if(document.visibilityState==="hidden")hiddenFrames++;if(!Number.isFinite(mediaTime))fallbackFrames++;
 if(lastFrame){const gap=now-lastFrame;stats.maxgap=Math.max(stats.maxgap,gap);if(gap>1600)stats.gaps++}lastFrame=now;
 const start=performance.now(),o=inspect();stats.frames++;stats[o.kind]++;
 if(o.kind!=="other")boostUntil=now+12000;
 if(burst||o.kind!=="other"){
  stats.burstFrames++;if(lastBurstFrame&&lastBurst){const gap=now-lastBurstFrame;stats.burstMaxGap=Math.max(stats.burstMaxGap,gap);if(gap>150)stats.burstGaps++}lastBurstFrame=now;lastBurst=1;
 }else{lastBurst=0;lastBurstFrame=0}
 const at=mode==="file"?session.base+media*1000:session.base+(now-session.perf);tracker.observe(o,at);stats.ms=Math.max(stats.ms,performance.now()-start);if(now-lastUi>700){lastUi=now;updateStatus(o)}
}
let lastErr=0;function guardedProbe(media){try{probe(media)}catch{if(Date.now()-lastErr>15000){lastErr=Date.now();diag("vision_error","");$("heartbeat").textContent="畫面分析出錯；診斷已記錄"}}}
function frameLoop(now,metadata){handle=null;if(!mode||frameReader)return;lastCallback=performance.now();callbackCount++;guardedProbe(metadata?.mediaTime);if(video.requestVideoFrameCallback)handle=video.requestVideoFrameCallback(frameLoop)}
function pump(){if(!mode)return;if(frameReader){if(performance.now()-processorLast<2500)return;endProcessor();lastMedia=-1;if(testCapture)testCapture.framePath="track-processor+video-fallback"}if(video.requestVideoFrameCallback&&handle===null)handle=video.requestVideoFrameCallback(frameLoop);if(!video.requestVideoFrameCallback||performance.now()-lastCallback>250)guardedProbe()}
function endProcessor(){processorGeneration++;const r=frameReader;frameReader=null;if(r)r.cancel().catch(()=>{});if(processorTrack)processorTrack.stop();processorTrack=null;processorFirst=null;probeFrame=null}
async function startProcessor(track){if(typeof globalThis.MediaStreamTrackProcessor!=="function")return false;let clone,reader;try{clone=track.clone();reader=new MediaStreamTrackProcessor({track:clone,maxBufferSize:2}).readable.getReader()}catch{clone?.stop();return false}const gen=++processorGeneration;processorTrack=clone;frameReader=reader;processorFirst=null;processorLast=performance.now();if(testCapture)testCapture.framePath="track-processor";try{while(mode==="live"&&gen===processorGeneration){const {done,value}=await reader.read();if(done)break;if(!value)continue;try{if(gen!==processorGeneration||mode!=="live")break;processorFrames++;processorLast=performance.now();if(processorFirst===null)processorFirst=value.timestamp;const media=(value.timestamp-processorFirst)/1e6;probeFrame=value;guardedProbe(media)}finally{probeFrame=null;value.close()}}}catch{if(testCapture&&gen===processorGeneration)testCapture.processorError=true}finally{try{await reader.cancel()}catch{}try{reader.releaseLock()}catch{}clone.stop();if(gen===processorGeneration){frameReader=null;processorTrack=null;processorFirst=null;lastMedia=-1;if(testCapture)testCapture.framePath="track-processor+video-fallback";pump()}}return true}
function captureMetrics(){if(!testCapture)return;Object.assign(testCapture,{stats:{...stats},processorFrames,callbacks:callbackCount,hiddenFrames,fallbackFrames,lastMedia,frameLayout,lastEventIndex:tracker.events.length-1})}
function stop(reason="已停止"){
 const wasLive=mode==="live";if(mode){closeSpan();tracker.stop(tracker.lastAt);summary();diag("session_end","");captureMetrics();if(testCapture){testCapture.endedAt=new Date().toISOString();testCapture.stopReason=reason}}recorder.stop("normal");
 epoch++;mode=null;endProcessor();if(handle!==null&&video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(handle);handle=null;
 for(const s of [stream,pending])if(s)for(const t of s.getTracks())t.stop();stream=pending=null;
 video.pause();video.srcObject=null;video.removeAttribute("src");if(url){URL.revokeObjectURL(url);url=null}
 $("captureStatus").textContent=reason;$("captureState").textContent="停止";flushUpdate();if(wasLive)finishAutoReport()
}
function allowCapture(surface,label){return surface==="window"&&titleTextOK(label)}
$("capture").onclick=async()=>{
 if(locked())return;
 stop();const token=epoch;let s=null,tmp=null,stage="picker";try{
 if(!navigator.mediaDevices?.getDisplayMedia)throw Error("unsupported");
 s=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:"window",frameRate:{ideal:30,max:30}},audio:false,monitorTypeSurfaces:"exclude",surfaceSwitching:"exclude"});
 if(epoch!==token){s.getTracks().forEach(t=>t.stop());return}
 pending=s;updateButtons();const t=s.getVideoTracks()[0],surface=t.getSettings().displaySurface;diag("capture_surface",["window","monitor","browser"].includes(surface)?surface:"unknown");if(surface!=="window")throw Error("not_window");
 stage="verify";let method=allowCapture(surface,t.label)?"track_title":null;
 if(!method){diag("capture_label",/^window:/i.test(t.label)?"opaque":"unverified");tmp=document.createElement("video");tmp.muted=true;tmp.playsInline=true;tmp.srcObject=s;await tmp.play();await waitFrame(tmp,token);let timer;try{method=await Promise.race([verifyVisual(tmp,token),new Promise((_,r)=>{timer=setTimeout(()=>r(Error("verify_timeout")),90000)})])}finally{clearTimeout(timer)}}
 if(epoch!==token){s.getTracks().forEach(t=>t.stop());return}if(!method)throw Error("visual_no_match");if(t.readyState!=="live")throw Error("no_frame");
 pending=null;stream=s;video.srcObject=s;await video.play();await waitFrame(video,token);if(epoch!==token)return;
 if(tracker.events.some(e=>e.run===runId()&&e.captureMode==="file")){tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),normalizeMap($("map").value))}setMap($("map").value,tracker.mapSource==="legacy-unverified"?"legacy-unverified":"manual");mode="live";recordingInfo=null;startSession();diag("capture_verified",method);beginAutoReport();if($("recordOpt").checked)recorder.start(s,{session:sid,build,base:session.base,run:runId()},{rotate:!!recordDirectory});
 t.onended=()=>{if(stream===s){diag("capture_ended","");stop("擷取中斷")}};t.onmute=()=>{if(stream===s){diag("capture_muted","");tracker.stop(tracker.lastAt);$("captureStatus").textContent="視窗暫時不可用"}};t.onunmute=()=>{if(stream===s){diag("capture_unmuted","");$("captureStatus").textContent="遊戲視窗恢復"}};
 $("captureStatus").textContent="已鎖定遊戲視窗，自動記錄寶箱";render();void startProcessor(t);pump();
 }catch(e){if(s)s.getTracks().forEach(t=>t.stop());if(epoch===token){const codes=["unsupported","not_window","visual_no_match","ocr_unavailable","verify_timeout","no_frame","cancelled"];const code=codes.includes(e.message)?e.message:stage==="picker"?(["NotAllowedError","NotReadableError","AbortError"].includes(e.name)?e.name:"picker_error"):"verification_error";diag("capture_rejected",code);stop(code==="unsupported"?"此瀏覽器不支援遊戲視窗擷取；可改用桌面 Edge／Chrome 或離線影片。":code==="not_window"?"請選擇遊戲視窗（不是整個螢幕或瀏覽器分頁）；若瀏覽器未提供視窗類型，請改用桌面 Edge／Chrome。":"擷取未開始："+code+"。匿名視窗請保持遊戲標題列可見。")}}finally{if(tmp)tmp.srcObject=null}
};
$("stop").onclick=()=>{diag("capture_stopped","");stop()};
$("preview").onchange=()=>video.classList.toggle("hidden-video",!$("preview").checked);
$("newRun").onclick=()=>{if(pending||busy||queue.length||recordSaving||tracker.current){alert("請等目前寶箱訊息結束再切換旅途。");return}const map=prompt("開始新旅途：輸入刷裝區域或行程（選填；空白代表未確認）。",tracker.map===UNKNOWN_MAP?"":tracker.map);if(map===null)return;closeSpan();tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),normalizeMap(map));setMap(map,"manual");openSpan();$("runFilter").value="";diag("new_run","");persist();render();$("runFilter").value=runId();render()};
$("runFilter").onchange=()=>{pageState.clear();render()};
$("map").onchange=()=>{const next=normalizeMap($("map").value);if(next===tracker.map)return;const existing=tracker.events.filter(e=>e.run===runId());if(existing.length){if(mode||tracker.map!==UNKNOWN_MAP||next===UNKNOWN_MAP||!confirm("將本旅途的未確認地圖補上玩家填寫的區域？不會修改其他旅途。")){$("map").value=tracker.map===UNKNOWN_MAP?"":tracker.map;alert("更換刷裝區域請使用新旅途；停止後可補填未確認地圖。");return}for(const e of existing){if(e.map===UNKNOWN_MAP){e.map=next;e.mapSource="manual"}}for(const r of routeSpans){if(r.run===runId()&&r.map===UNKNOWN_MAP){r.map=next;r.mapSource="manual"}}}else if(mode){closeSpan()}setMap(next,"manual");if(mode&&!activeSpan)openSpan();persist();render()};
function enqueue(job){if(!job.snapshot||queue.length>=24){stats.dropped++;tracker.resolveAttempts(job.id,[],()=>retainOCREvidence(job));diag("ocr_drop","");return}queue.push(job);stats.queued++;processQueue()}
function ocrVariant(source){const c=document.createElement("canvas");c.width=source.width;c.height=source.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(source,0,0);const d=x.getImageData(0,0,c.width,c.height),hist=new Uint32Array(256);for(let i=0;i<d.data.length;i+=4)hist[d.data[i]]++;let total=d.data.length/4,sum=0,left=0,weight=0,best=-1,cut=155;for(let i=0;i<256;i++)sum+=i*hist[i];for(let i=0;i<256;i++){weight+=hist[i];if(!weight||weight===total)continue;left+=i*hist[i];const diff=left/weight-(sum-left)/(total-weight),score=weight*(total-weight)*diff*diff;if(score>best){best=score;cut=i}}for(let i=0;i<d.data.length;i+=4){const p=d.data[i]<=cut?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=p}x.putImageData(d,0,0);return c}
function confidence(r){return Math.max(0,Math.min(100,Math.round(r.data.confidence||0)))}
async function readOCR(image,variant,whitelist=""){await worker.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:whitelist});return worker.recognize(variant?ocrVariant(image):image)}
async function recognizeSnapshot(shot,variant){
 if(!shot?.name){const r=await readOCR(shot,variant),t=String(r.data.text||"");return {text:t,conf:confidence(r),valid:!!C.parseReward(t,true)&&/[!！]{2}\s*$/.test(t)}}
 let nameRaw=shot.hint||"",nconf=100;if(!shot.hint){const r=await readOCR(shot.name,variant);nameRaw=String(r.data.text||"");nconf=confidence(r)}
 const name=nameRaw.normalize("NFKC").replace(/\s+/g,"");
 const nameOK=!!name&&(!Number.isInteger(shot.nameLength)||Array.from(name).length===shot.nameLength)&&!/[!?<>{}=\uFFFD]/.test(name);
 if(shot.implicit)return {text:name?"獲得了"+name+"x1!!":"",nameRaw,qtyRaw:"",conf:nconf,valid:nameOK};
 const r=await readOCR(shot.qty,variant,shot.comma?"0123456789,":"0123456789"),qtyRaw=String(r.data.text||""),raw=qtyRaw.normalize("NFKC").replace(/\s+/g,""),q=raw.replace(/,/g,"");
 const qtyOK=/^[1-9][0-9]*$/.test(q)&&q.length===shot.digits&&(shot.comma?/^[1-9][0-9]{0,2},[0-9]{3}$/.test(raw):raw===q);
 return {text:name&&q?"獲得了"+name+"x"+q+"!!":"",nameRaw,qtyRaw,conf:Math.min(nconf,confidence(r)),valid:nameOK&&qtyOK}
}
async function processQueue(){if(busy||!queue.length)return;busy=true;const job=queue.shift();scheduleUpdate();const attempts=[];try{
 const shots=job.snapshots?.length?job.snapshots:job.snapshot?[job.snapshot]:[];
 if(!shots.length)throw Error("no_snapshot");
 if(!globalThis.Tesseract)throw Error("ocr_unavailable");if(!worker){$("ocrState").textContent="首次載入繁體 OCR 字庫…";worker=await Tesseract.createWorker("chi_tra+eng",1);await worker.setParameters({tessedit_pageseg_mode:"7"})}
 for(let i=0;i<shots.length&&i<4;i++){const result=await recognizeSnapshot(shots[i],i%2===1);attempts.push({...result,frame:i,variant:i%2?"otsu":"gray"});if(i>=1&&C.ocrDecision(attempts).value)break}
 stats.ocr++;diag("ocr_completed","confidence_bucket="+Math.floor(Math.min(...attempts.map(x=>x.conf))/10)*10);tracker.resolveAttempts(job.id,attempts,()=>retainOCREvidence(job))
 }catch{tracker.resolveAttempts(job.id,attempts,()=>retainOCREvidence(job));diag("ocr_failed","");if(worker){try{await worker.terminate()}catch{}worker=null}}finally{busy=false;$("ocrState").textContent=queue.length?"處理下一筆":"待新物品";scheduleUpdate();if(queue.length)setTimeout(processQueue,0);else if(mode!=="live"&&reportCapture)finishAutoReport();if(!mode)captureMetrics()}}
$("replay").onchange=async()=>{const file=$("replay").files[0];if(!file||locked())return;if(!confirm("影片回放也會新增本機寶箱紀錄，是否開始新旅途？")){$("replay").value="";return}stop();tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),normalizeMap($("map").value));setMap($("map").value,"manual");const token=epoch;url=URL.createObjectURL(file);video.src=url;try{await video.play();await waitFrame(video,token);if(token!==epoch)return;mode="file";startSession();diag("replay_start","");$("captureStatus").textContent="離線影片回放（不列為實機資料）";render();pump()}catch{stop("影片無法讀取")}};
video.addEventListener("ended",()=>{if(mode==="file")stop("離線影片結束")});

$("export").onclick=()=>{if(locked())return;downloadJSON(testExport(),"daphne-chests-"+new Date().toISOString().replace(/[:.]/g,"-")+".json")};
window.addEventListener("error",()=>diag("js_error",""));window.addEventListener("unhandledrejection",()=>diag("promise_error",""));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){if(mode)summary();exitReport()}});
window.addEventListener("pagehide",exitReport);
window.addEventListener("beforeunload",e=>{if(recorder.job||recordSaving||tracker.events.length||routeSpans.length){e.preventDefault();e.returnValue=""}});
setInterval(pump,50);setInterval(()=>{if(mode){summary();scheduleUpdate()}},15000);resetReportTimer();diag("page_loaded","");refreshArchives();render();
