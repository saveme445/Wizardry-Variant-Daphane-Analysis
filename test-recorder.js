/* Optional local acceptance recording. Never uploads or captures audio. */
(function(root){
"use strict";
const CAP=128*1024*1024;
class LocalTestRecorder {
 constructor({onState=()=>{},onFile=()=>{},onLog=()=>{},Recorder=globalThis.MediaRecorder,makeStream=tracks=>new MediaStream(tracks),clock=()=>Date.now(),limit=CAP}={}){Object.assign(this,{onState,onFile,onLog,Recorder,makeStream,clock,limit});this.job=null}
 start(stream,meta={}){
  if(this.job)return false;const tracks=stream?.getVideoTracks?.()||[];
  if(!tracks.length||!this.Recorder){this.onState("此瀏覽器不支援測試錄影");this.onLog("record_error","unsupported");return false}
  try{
   const candidates=["video/webm;codecs=vp8","video/webm","video/mp4"];
   const mime=candidates.find(x=>this.Recorder.isTypeSupported?.(x));
   const rec=new this.Recorder(this.makeStream(tracks),{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:1800000});
   const j={rec,parts:[],bytes:0,started:this.clock(),meta:{...meta},reason:"normal"};this.job=j;
   rec.ondataavailable=e=>{if(!e.data?.size)return;j.parts.push(e.data);j.bytes+=e.data.size;if(j.bytes>=this.limit&&rec.state!=="inactive")this.stop("limit")};
   rec.onerror=()=>{j.reason="error";this.onLog("record_error","encoder");this.stop("error")};
   rec.onstop=()=>{
    const mimeType=rec.mimeType||j.parts[0]?.type||"video/webm",blob=new Blob(j.parts,{type:mimeType});
    const end=this.clock(),ext=mimeType.includes("mp4")?"mp4":"webm";
    const name="daphne-"+new Date(j.started).toISOString().replace(/[:.]/g,"-")+"."+ext;
    j.parts=[];if(this.job===j)this.job=null;
    const info={...j.meta,filename:name,started:j.started,ended:end,bytes:blob.size,reason:j.reason,mimeType};
    this.onLog("record_stop",j.reason);
    if(blob.size){this.onFile(blob,info);this.onState(j.reason==="limit"?"已達錄影容量上限，檔案已準備下載；遊戲分析仍可繼續":"錄影完成，可下載本機影片")}
    else this.onState("未取得可保存的錄影");
   };
   rec.start(1000);this.onLog("record_start","");this.onState("測試錄影中（僅本機、不含聲音）");return true
  }catch{this.job=null;this.onLog("record_error","start");this.onState("測試錄影啟動失敗，寶箱辨識仍可繼續");return false}
 }
 stop(reason="normal"){const j=this.job;if(!j)return;if(j.reason==="normal")j.reason=reason;if(j.rec.state!=="inactive")try{j.rec.stop()}catch{this.onState("錄影停止失敗，請保留頁面")}}
}
root.DaphneRecorder={LocalTestRecorder,CAP};
})(globalThis);
