/* Optional local recording. No audio/upload. Rotate only when a directory is configured. */
(function(root){
"use strict";
const CAP=128*1024*1024, SEGMENT_MS=300000;
class LocalTestRecorder{
 constructor({onState=()=>{},onFile=()=>{},onLog=()=>{},Recorder=globalThis.MediaRecorder,makeStream=tracks=>new MediaStream(tracks),clock=()=>Date.now(),limit=CAP,segmentMs=SEGMENT_MS}={}){Object.assign(this,{onState,onFile,onLog,Recorder,makeStream,clock,limit,segmentMs});this.job=null}
 start(stream,meta={},options={}){
  if(this.job)return false;
  const tracks=stream?.getVideoTracks?.()||[];
  if(!tracks.length||!this.Recorder){this.onState("此瀏覽器不支援測試錄影");this.onLog("record_error","unsupported");return false}
  const s={tracks,meta:{...meta},rotate:options.rotate===true,segment:0,stopping:false,part:null,previousEnd:null};this.job=s;
  return this.open(s);
 }
 open(s){
  if(this.job!==s||s.stopping||!s.tracks.some(t=>t.readyState!=="ended")){if(this.job===s)this.job=null;this.onState("錄影已結束");return false}
  try{
   const mime=["video/webm;codecs=vp8","video/webm","video/mp4"].find(x=>this.Recorder.isTypeSupported?.(x));
   const rec=new this.Recorder(this.makeStream(s.tracks),{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:1800000});
   const j={rec,parts:[],bytes:0,started:this.clock(),reason:"normal",segment:++s.segment};s.part=j;
   rec.ondataavailable=e=>{if(!e.data?.size)return;j.parts.push(e.data);j.bytes+=e.data.size;
    if(rec.state!=="inactive"&&(j.bytes>=this.limit||(s.rotate&&this.clock()-j.started>=this.segmentMs))){
     j.reason="limit";if(!s.rotate)s.stopping=true;try{rec.stop()}catch{this.stop("error")}
    }};
   rec.onerror=()=>{this.onLog("record_error","encoder");this.stop("error")};
   rec.onstop=async()=>{
    const ended=this.clock(),mimeType=rec.mimeType||j.parts[0]?.type||"video/webm",blob=new Blob(j.parts,{type:mimeType}),ext=mimeType.includes("mp4")?"mp4":"webm";
    j.parts=[];s.part=null;
    const info={...s.meta,filename:"daphne-"+new Date(j.started).toISOString().replace(/[:.]/g,"-")+"-part"+String(j.segment).padStart(3,"0")+"."+ext,segment:j.segment,started:j.started,ended,previousEnd:s.previousEnd,gapMs:s.previousEnd===null?null:Math.max(0,j.started-s.previousEnd),bytes:blob.size,reason:j.reason,mimeType};
    this.onLog("record_stop",j.reason);let ok=false;
    if(blob.size){try{ok=(await this.onFile(blob,info))!==false}catch{this.onLog("record_error","save")}}
    s.previousEnd=ended;
    if(this.job!==s)return;
    if(ok&&s.rotate&&!s.stopping&&j.reason==="limit"&&s.tracks.some(t=>t.readyState!=="ended")){this.open(s);return}
    this.job=null;
    this.onState(!ok?"錄影保存未確認；請保留頁面並下載最後一段":j.reason==="limit"&&!s.rotate?"已達容量上限；若需長時間錄影，請先選資料夾":"錄影完成，可下載最後一段");
   };
   rec.start(1000);this.onLog("record_start","");this.onState("測試錄影中（第 "+j.segment+" 段，僅本機、不含聲音）");return true
  }catch{this.job=null;this.onLog("record_error","start");this.onState("測試錄影啟動失敗，寶箱辨識仍可繼續");return false}
 }
 stop(reason="normal"){const s=this.job;if(!s)return;s.stopping=true;const j=s.part;if(!j)return;if(j.reason==="normal"||reason==="error")j.reason=reason;if(j.rec.state!=="inactive")try{j.rec.stop()}catch{this.onState("錄影停止失敗，請保留頁面")}}
}
root.DaphneRecorder={LocalTestRecorder,CAP,SEGMENT_MS};
})(globalThis);
