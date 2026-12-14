/* v0.4 chest-only client */
"use strict";
const C=DaphneChest,$=id=>document.getElementById(id),KEY="daphne-chest-v04",LOGKEY="daphne-safe-diagnostics-v1",build=C.VERSION,video=$("video");
let stream=null,pending=null,epoch=0,mode=null,url=null,handle=null,lastMedia=-1,lastProbe=0,lastFrame=0,lastUi=0,frameLayout=null,worker=null,busy=false,queue=[],session=null,runNumber=1;
let boostUntil=0,lastCallback=0,lastBurst=0,lastBurstFrame=0,callbackCount=0,hiddenFrames=0,fallbackFrames=0,trackFPS=0;let stats={burstFrames:0,burstGaps:0,burstMaxGap:0,frames:0,gaps:0,maxgap:0,ms:0,trap:0,known:0,complete:0,partial:0,other:0,queued:0,dropped:0,ocr:0};
let localLog=[],pageCounts=Object.create(null);let updateTimer=null,recordingURL=null,recordingInfo=null;const sid=crypto.randomUUID().slice(0,8);
function readLog(){try{const a=JSON.parse(localStorage.getItem(LOGKEY)||"[]");return Array.isArray(a)?a:[]}catch{return localLog}}
function diag(code,detail=""){pageCounts[code]=(pageCounts[code]||0)+1;const a=readLog();a.push({id:crypto.randomUUID(),session:sid,build,at:new Date().toISOString(),code,detail});localLog=a.slice(-500);try{localStorage.setItem(LOGKEY,JSON.stringify(localLog))}catch{};$("diag").textContent=localLog.slice(-8).map(e=>e.at.slice(11,19)+" "+e.code+" "+e.detail).join("\n")}
let saved={events:[],run:1,map:"白堊狼穴 B3F"};try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s&&Array.isArray(s.events))saved=s}catch{}
runNumber=Math.max(1,Number(saved.run)||1);$("map").value=String(saved.map||"白堊狼穴 B3F");function runId(){return "R"+String(runNumber).padStart(3,"0")}
const tracker=new C.Tracker({run:runId(),map:$("map").value,onChange:()=>scheduleUpdate(),onOCR:job=>enqueue(job),onLog:diag});
tracker.events=saved.events;for(const e of tracker.events){if(e.status==="open")e.status="interrupted";for(const m of e.messages||[]){m.best=null;if(["ocr_pending","partial","candidate"].includes(m.status))m.status="unread"}}
tracker.seq=Math.max(0,...tracker.events.map(e=>Number(e.id.slice(1))||0));tracker.messageSeq=Math.max(0,...tracker.events.flatMap(e=>e.messages.map(m=>Number(m.id.slice(1))||0)));
function serial(){return tracker.events.map(e=>({...e,messages:e.messages.map(({best,...m})=>m)}))}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({events:serial(),run:runNumber,map:tracker.map}))}catch{$("storage").textContent="本機儲存空間不足，請匯出 JSON"}}
function scheduleUpdate(){
 if(updateTimer!==null)return;
 updateTimer=setTimeout(()=>{updateTimer=null;persist();render()},200);
}
function flushUpdate(){if(updateTimer!==null){clearTimeout(updateTimer);updateTimer=null}persist();render()}
const recorder=new DaphneRecorder.LocalTestRecorder({
 onState:s=>{$("recordState").textContent=s;updateButtons()},
 onLog:diag,
 onFile:(blob,info)=>{
  if(recordingURL)URL.revokeObjectURL(recordingURL);
  recordingInfo=info;recordingURL=URL.createObjectURL(blob);
  const a=$("recordDownload");a.href=recordingURL;a.download=info.filename;a.hidden=false;
  a.click();updateButtons()
 }
});
try{$("recordOpt").checked=localStorage.getItem("daphne-test-record-opt")==="yes"}catch{}
$("recordOpt").onchange=()=>{try{localStorage.setItem("daphne-test-record-opt",$("recordOpt").checked?"yes":"no")}catch{};if(!$("recordOpt").checked&&recorder.job)recorder.stop("normal")};
function updateButtons(){$("reset").disabled=!!mode||!!pending||!!stream||busy||queue.length>0||!!recorder.job;$("capture").disabled=!!mode||!!pending||!!recorder.job||busy||queue.length>0;}
$("reset").onclick=()=>{
 if(mode||pending||stream||busy||queue.length||recorder.job)return;
 if(!confirm("清除本機所有寶箱與旅途紀錄，重新從第 1 趟、第 1 箱開始？已下載錄影與 GitHub 診斷不會刪除。"))return;
 if(updateTimer!==null){clearTimeout(updateTimer);updateTimer=null}
 tracker.events=[];tracker.current=null;tracker.message=null;tracker.seq=0;tracker.messageSeq=0;tracker.lastAt=0;tracker.lastReward=-Infinity;tracker.trapAt=-Infinity;tracker.trapOn=false;tracker.pendingGap=false;runNumber=1;tracker.run=runId();tracker.captureMode="unknown";
 $("runFilter").value=runId();session=null;diag("data_reset","");flushUpdate();$("runFilter").value=runId();render()
};
function cell(tr,v,tag="td"){const td=document.createElement(tag);td.textContent=v;tr.append(td);return td}
function shortId(id){return String(Number(String(id).slice(1))||id)}
function render(){
 const selected=$("runFilter").value||runId(),runs=[...new Set([runId(),...tracker.events.map(e=>e.run)])].sort();
 $("runFilter").replaceChildren(new Option("全部旅途","all"),...runs.map(r=>new Option(shortId(r),r)));$("runFilter").value=selected==="all"||runs.includes(selected)?selected:runId();
 const es=tracker.events.filter(e=>$("runFilter").value==="all"||e.run===$("runFilter").value),p=C.pivot(es);
 $("chestCount").textContent=p.rows.length;$("itemCount").textContent=Object.values(p.totals).reduce((a,b)=>a+b,0);$("pendingCount").textContent=p.rows.reduce((a,b)=>a+b.unknown,0);
 $("runLabel").textContent="旅途 "+shortId(runId())+"｜"+tracker.map;
 const table=$("table");table.replaceChildren();const head=document.createElement("tr");for(const x of ["地圖","箱","趟","物品"])cell(head,x,"th");table.append(head);
 for(const e of p.rows){
  const tr=document.createElement("tr");tr.title=(e.captureMode==="file"?"離線影片":e.captureMode==="live"?"實機":"未知")+"｜"+e.source+"｜"+e.status;
  for(const v of [e.map,shortId(e.id),shortId(e.run)])cell(tr,v);
  const loot=cell(tr,"");for(const [name,qty] of Object.entries(e.items)){const item=document.createElement("div");item.className="loot-line";const n=document.createElement("span"),q=document.createElement("span");n.textContent=name;q.textContent="×"+qty;item.append(n,q);loot.append(item)}
  if(e.unknown||!Object.keys(e.items).length){const note=document.createElement("small");note.textContent=e.unknown?"未讀 "+e.unknown+" 筆":"尚無已辨識物品";loot.append(note)}table.append(tr)
 }
 if(!p.rows.length){const row=document.createElement("tr"),td=cell(row,"尚無寶箱紀錄");td.colSpan=4;table.append(row)}
 const sum=$("itemSummary");sum.replaceChildren();const sh=document.createElement("tr");for(const x of ["物品","數目","出現地點"])cell(sh,x,"th");sum.append(sh);
 const aggregate=C.itemSummary(es);for(const item of aggregate){const tr=document.createElement("tr");cell(tr,item.name);cell(tr,item.qty);cell(tr,item.locations.join("、"));sum.append(tr)}
 if(!aggregate.length){const tr=document.createElement("tr"),td=cell(tr,"尚無已辨識物品");td.colSpan=3;sum.append(tr)}
 const modes=new Set(es.map(e=>e.captureMode));$("summaryScope").textContent=($("runFilter").value==="all"?"全部旅途":"旅途 "+shortId($("runFilter").value))+"｜"+aggregate.length+" 種物品｜僅已辨識數量"+(modes.has("file")?"｜包含離線影片紀錄":"");
 const list=$("messages");if($("details").open){list.replaceChildren();for(const e of [...es].reverse())for(const m of [...e.messages].reverse()){
 const row=document.createElement("div");row.className="message";const txt=document.createElement("span");txt.textContent="箱 "+shortId(e.id)+" · "+(m.status==="recorded"?m.value.name+" ×"+m.value.qty+" ["+(m.value.method==="manual"?"已修正":m.value.method==="template"?"模板候選":"OCR 候選")+"]":m.status==="ocr_pending"?"OCR 處理中":m.status==="partial"||m.status==="candidate"?"訊息顯示中":"未完整辨識"+(m.raw?"："+m.raw:""));row.append(txt);
 if(m.status==="recorded"||m.status==="unread"){const b=document.createElement("button");b.textContent="修正";b.onclick=()=>{const name=prompt("物品名稱（留空取消）",m.value?.name||"");if(!name?.trim())return;const raw=prompt("物品數量",String(m.value?.qty||1));if(raw===null)return;const qty=Number(raw);if(!Number.isSafeInteger(qty)||qty<1||qty>999999){alert("數量必須為正整數");return}m.value={name:name.normalize("NFKC").trim(),qty,method:"manual",confidence:null};m.status="recorded";diag("reward_corrected","");persist();render()};row.append(b)}list.append(row)
 }
 } $("queue").textContent=queue.length+(busy?1:0);updateButtons();
}
$("details").addEventListener("toggle",render);
function summary(){if(!session||!stats.frames)return;const s=stats;diag("chest_summary","frames="+s.frames+" gaps="+s.gaps+" maxgap="+Math.min(999999,Math.round(s.maxgap))+" ms="+Math.min(999999,Math.round(s.ms))+" trap="+s.trap+" known="+s.known+" complete="+s.complete+" partial="+s.partial+" other="+s.other+" queued="+s.queued+" dropped="+s.dropped+" ocr="+s.ocr);diag("burst_summary","frames="+s.burstFrames+" gaps="+s.burstGaps+" maxgap="+Math.min(999999,Math.round(s.burstMaxGap)));diag("capture_health","callbacks="+callbackCount+" hidden="+hiddenFrames+" fallback="+fallbackFrames+" trackfps="+trackFPS)}
function startSession(){session={at:new Date().toISOString(),startChest:tracker.events.length,base:Math.max(Date.now(),tracker.lastAt+1),perf:performance.now()};tracker.captureMode=mode;stats={burstFrames:0,burstGaps:0,burstMaxGap:0,frames:0,gaps:0,maxgap:0,ms:0,trap:0,known:0,complete:0,partial:0,other:0,queued:0,dropped:0,ocr:0};lastMedia=-1;lastProbe=0;lastFrame=0;frameLayout=null;boostUntil=0;lastCallback=0;lastBurst=0;lastBurstFrame=0;callbackCount=0;hiddenFrames=0;fallbackFrames=0;trackFPS=Math.round(stream?.getVideoTracks()[0]?.getSettings().frameRate||0);diag("session_start","");diag("capture_size",video.videoWidth+"x"+video.videoHeight)}
function updateStatus(o){$("heartbeat").textContent=video.videoWidth+" × "+video.videoHeight+"｜"+stats.frames+" 張｜"+(o.kind==="trap"?"解除陷阱":o.kind==="known"||o.kind==="complete"?"完整物品訊息":o.kind==="partial"?"文字顯示中":"等待寶箱")+"｜"+(C.samplingInterval(performance.now(),boostUntil,!!tracker.current)===30?"高速擷取":"一般擷取")+"｜高速影格 "+stats.burstFrames+"｜處理 "+Math.round(stats.ms)+" ms（最大）";$("captureState").textContent=tracker.current?"箱 "+shortId(tracker.current.id)+" 開箱中":"等待下一個寶箱"}
function frameCrop(v,x,y,w,h,scale=2){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(v.videoWidth*w*scale));c.height=Math.max(1,Math.round(v.videoHeight*h*scale));c.getContext("2d").drawImage(v,v.videoWidth*x,v.videoHeight*y,v.videoWidth*w,v.videoHeight*h,0,0,c.width,c.height);return c}
function titleTextOK(s){const x=String(s).normalize("NFKC").toLowerCase().replace(/[^a-z]/g,"");return /wizardryvariants?daphn[ea]/.test(x)||/wizardry[a-z]{0,18}daphne/.test(x)}
function mapTextOK(s){const x=String(s).normalize("NFKC").replace(/\s+/g,"");return /白堊狼穴/.test(x)&&/B[1-9]\d?F/i.test(x)}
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
  await w.terminate();w=null;check();
  $("captureStatus").textContent="標題列未讀到，正在辨識地圖標題（請打開白堊狼穴地圖）…";
  w=await Tesseract.createWorker("chi_tra+eng",1);check();await w.setParameters({tessedit_pageseg_mode:"11"});
  const m=await w.recognize(frameCrop(v,.22,.02,.56,.24,3));check();if(mapTextOK(m.data.text))return "map_title";
  return null;
 }finally{if(w)try{await w.terminate()}catch{}}
}

const roi=document.createElement("canvas");roi.width=620;roi.height=46;const rc=roi.getContext("2d",{willReadFrequently:true});
const trap=document.createElement("canvas");trap.width=102;trap.height=21;const tc=trap.getContext("2d",{willReadFrequently:true});
function Y(y,m){return m===1?(y-29)/893:y/922}
function drawRegion(ctx,x,y,w,h,m){const vw=video.videoWidth,vh=video.videoHeight;ctx.drawImage(video,x/1588*vw,Y(y,m)*vh,w/1588*vw,(Y(y+h,m)-Y(y,m))*vh,0,0,ctx.canvas.width,ctx.canvas.height)}
function readReward(m){drawRegion(rc,590,737,620,46,m);return C.inspect(C.poolRGBA(rc.getImageData(0,0,620,46).data,620,46))}
function snap(o,m){const x=590+2*o.x-4,y=737+2*o.y-5,w=Math.max(80,Math.min(610,2*o.width+16)),h=30;const c=document.createElement("canvas");c.width=w*3+24;c.height=h*3+24;const cx=c.getContext("2d",{willReadFrequently:true});cx.fillStyle="#fff";cx.fillRect(0,0,c.width,c.height);cx.drawImage(video,x/1588*video.videoWidth,Y(y,m)*video.videoHeight,w/1588*video.videoWidth,(Y(y+h,m)-Y(y,m))*video.videoHeight,12,12,w*3,h*3);const d=cx.getImageData(12,12,w*3,h*3);for(let i=0;i<d.data.length;i+=4){const g=.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2],p=255-g;d.data[i]=d.data[i+1]=d.data[i+2]=p}cx.putImageData(d,12,12);return c}
function inspect(){
 let m=frameLayout??0,o=readReward(m);if(o.score<.77){const alt=1-m,a=readReward(alt);if(a.score>o.score){o=a;m=alt}}
 if(o.kind!=="other"){frameLayout=m;if(o.kind==="complete")o.snapshot=()=>snap(o,m);return o}
 for(const layout of [m,1-m]){drawRegion(tc,540,45,510,105,layout);if(C.trapRGBA(tc.getImageData(0,0,102,21).data))return {kind:"trap"}}
 return {kind:"other"}
}
function probe(mediaTime){
 if(!mode||video.readyState<2||!video.videoWidth||video.seeking||stream?.getVideoTracks()[0]?.muted)return;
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
function frameLoop(now,metadata){handle=null;if(!mode)return;lastCallback=performance.now();callbackCount++;guardedProbe(metadata?.mediaTime);if(video.requestVideoFrameCallback)handle=video.requestVideoFrameCallback(frameLoop)}
function pump(){if(!mode)return;if(video.requestVideoFrameCallback&&handle===null)handle=video.requestVideoFrameCallback(frameLoop);if(!video.requestVideoFrameCallback||performance.now()-lastCallback>250)guardedProbe()}
function stop(reason="已停止"){
 if(mode){tracker.stop(tracker.lastAt);summary();diag("session_end","")}recorder.stop("normal");
 epoch++;mode=null;if(handle!==null&&video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(handle);handle=null;
 for(const s of [stream,pending])if(s)for(const t of s.getTracks())t.stop();stream=pending=null;
 video.pause();video.srcObject=null;video.removeAttribute("src");if(url){URL.revokeObjectURL(url);url=null}
 $("captureStatus").textContent=reason;$("captureState").textContent="停止";flushUpdate()
}
function allowCapture(surface,label){return surface==="window"&&titleTextOK(label)}
$("capture").onclick=async()=>{
 if(mode||pending||recorder.job||busy||queue.length)return;
 stop();const token=epoch;let s=null,tmp=null,stage="picker";try{
 if(!navigator.mediaDevices?.getDisplayMedia)throw Error("unsupported");
 s=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:"window",frameRate:{ideal:30,max:30}},audio:false,monitorTypeSurfaces:"exclude",surfaceSwitching:"exclude"});
 if(epoch!==token){s.getTracks().forEach(t=>t.stop());return}
 pending=s;updateButtons();const t=s.getVideoTracks()[0],surface=t.getSettings().displaySurface;diag("capture_surface",["window","monitor","browser"].includes(surface)?surface:"unknown");if(surface!=="window")throw Error("not_window");
 stage="verify";let method=allowCapture(surface,t.label)?"track_title":null;
 if(!method){diag("capture_label",/^window:/i.test(t.label)?"opaque":"unverified");tmp=document.createElement("video");tmp.muted=true;tmp.playsInline=true;tmp.srcObject=s;await tmp.play();await waitFrame(tmp,token);let timer;try{method=await Promise.race([verifyVisual(tmp,token),new Promise((_,r)=>{timer=setTimeout(()=>r(Error("verify_timeout")),90000)})])}finally{clearTimeout(timer)}}
 if(epoch!==token){s.getTracks().forEach(t=>t.stop());return}if(!method)throw Error("visual_no_match");if(t.readyState!=="live")throw Error("no_frame");
 pending=null;stream=s;video.srcObject=s;await video.play();await waitFrame(video,token);if(epoch!==token)return;
 if(tracker.events.some(e=>e.run===runId()&&e.captureMode==="file")){tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),$("map").value.trim()||"未確認地圖")}tracker.map=$("map").value.trim()||"未確認地圖";mode="live";recordingInfo=null;startSession();diag("capture_verified",method);if($("recordOpt").checked)recorder.start(s,{session:sid,build,base:session.base,run:runId()});
 t.onended=()=>{if(stream===s){diag("capture_ended","");stop("擷取中斷")}};t.onmute=()=>{if(stream===s){diag("capture_muted","");tracker.stop(tracker.lastAt);$("captureStatus").textContent="視窗暫時不可用"}};t.onunmute=()=>{if(stream===s){diag("capture_unmuted","");$("captureStatus").textContent="遊戲視窗恢復"}};
 $("captureStatus").textContent="已鎖定遊戲視窗，自動記錄寶箱";render();pump();
 }catch(e){if(s)s.getTracks().forEach(t=>t.stop());if(epoch===token){const codes=["unsupported","not_window","visual_no_match","ocr_unavailable","verify_timeout","no_frame","cancelled"];const code=codes.includes(e.message)?e.message:stage==="picker"?(["NotAllowedError","NotReadableError","AbortError"].includes(e.name)?e.name:"picker_error"):"verification_error";diag("capture_rejected",code);stop("擷取未開始："+code+"。匿名視窗請保持遊戲標題列可見。")}}finally{if(tmp)tmp.srcObject=null}
};
$("stop").onclick=()=>{diag("capture_stopped","");stop()};
$("preview").onchange=()=>video.classList.toggle("hidden-video",!$("preview").checked);
$("newRun").onclick=()=>{if(!confirm("結束目前旅途紀錄，開始新旅途？"))return;tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),$("map").value.trim()||"未確認地圖");$("runFilter").value="";diag("new_run","");persist();render();$("runFilter").value=runId();render()};
$("runFilter").onchange=render;
$("map").onchange=()=>{if(mode||tracker.events.some(e=>e.run===runId())){$("map").value=tracker.map;alert("已有本旅途紀錄；更換地圖請先開始新旅途。");return}tracker.map=$("map").value.trim()||"未確認地圖";persist();render()};
function enqueue(job){if(!job.snapshot||queue.length>=24){stats.dropped++;tracker.resolve(job.id,"",0);diag("ocr_drop","");return}queue.push(job);stats.queued++;processQueue()}
async function processQueue(){if(busy||!queue.length)return;busy=true;const job=queue.shift();scheduleUpdate();try{if(!globalThis.Tesseract)throw Error("ocr_unavailable");if(!worker){$("ocrState").textContent="首次載入繁體 OCR 字庫…";worker=await Tesseract.createWorker("chi_tra+eng",1);await worker.setParameters({tessedit_pageseg_mode:"7"})}const r=await worker.recognize(job.snapshot);const conf=Math.max(0,Math.min(100,Math.round(r.data.confidence||0)));stats.ocr++;diag("ocr_completed","confidence_bucket="+Math.floor(conf/10)*10);tracker.resolve(job.id,r.data.text,conf)}catch{tracker.resolve(job.id,"",0);diag("ocr_failed","");if(worker){try{await worker.terminate()}catch{}worker=null}}finally{busy=false;$("ocrState").textContent=queue.length?"處理下一筆":"待新物品";scheduleUpdate();if(queue.length)setTimeout(processQueue,0)}}
$("replay").onchange=async()=>{const file=$("replay").files[0];if(!file)return;if(!confirm("影片回放也會新增本機寶箱紀錄，是否開始新旅途？")){$("replay").value="";return}stop();tracker.nextRun("R"+String(++runNumber).padStart(3,"0"),$("map").value.trim()||"未確認地圖");const token=epoch;url=URL.createObjectURL(file);video.src=url;try{await video.play();await waitFrame(video,token);if(token!==epoch)return;mode="file";startSession();diag("replay_start","");$("captureStatus").textContent="離線影片回放（不列為實機資料）";render();pump()}catch{stop("影片無法讀取")}};
video.addEventListener("ended",()=>{if(mode==="file")stop("離線影片結束")});
$("export").onclick=()=>{const data={schema:"daphne-chest-v04",version:build,events:serial(),run:runNumber,recording:recordingInfo};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download="daphne-chests.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$("report").onclick=()=>{summary();const logs=readLog().filter(e=>e.build===build&&e.session===sid);const cnt=pageCounts;const first=logs.filter(e=>["session_start","capture_size","capture_surface","capture_verified","capture_rejected","replay_start"].includes(e.code)).slice(-8);const last=logs.filter(e=>!["chest_summary","burst_summary","capture_health"].includes(e.code)&&!first.includes(e)).slice(-14);const sums=[...logs.filter(e=>e.code==="chest_summary").slice(-1),...logs.filter(e=>e.code==="burst_summary").slice(-1),...logs.filter(e=>e.code==="capture_health").slice(-1)];const body="Sanitized chest acceptance diagnostics ("+build+")\n\nPage event counts: "+Object.entries(cnt).map(([k,v])=>k+"="+v).join(" ")+"\n\n"+[...first,...sums,...last].map(e=>e.at+" "+e.code+" "+e.detail).join("\n");window.open("https://github.com/saveme445/Wizardry-Variant-Daphane-Analysis/issues/new?title="+encodeURIComponent("Acceptance diagnostic report")+"&body="+encodeURIComponent(body),"_blank","noopener,noreferrer")};
window.addEventListener("storage",e=>{if(e.key===LOGKEY)localLog=readLog()});
window.addEventListener("error",()=>diag("js_error",""));window.addEventListener("unhandledrejection",()=>diag("promise_error",""));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){persist();if(mode)summary()}});
window.addEventListener("beforeunload",e=>{persist();if(recorder.job){e.preventDefault();e.returnValue=""}});
setInterval(pump,50);setInterval(()=>{if(mode)summary()},15000);diag("page_loaded","");render();
