/* Offline, no GitHub Actions or network. Requires Node 18+ and ffmpeg. */
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createContext,runInContext} from "node:vm";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const video=process.argv[2],fps=Number(process.argv[3]||30);
if(!video||![15,30].includes(fps))throw Error("usage: node tests/reward-vision-regression.mjs <original.webm> [15|30]");
const sha=createHash("sha256").update(readFileSync(video)).digest("hex");
assert.equal(sha,"00109f2fd4ed35433343bb831771935cdb7289617d2cf3a91e33a8c8b56a3822","This fixture is specific to the original annotated recording.");
const context=createContext({atob});
for(const f of ["chest-core.js","reward-vision.js"])runInContext(readFileSync(new URL("../"+f,import.meta.url),"utf8"),context,{filename:f});
const C=context.DaphneChest,V=context.DaphneRewardVision;
const p=spawnSync("ffmpeg",["-hide_banner","-loglevel","error","-i",video,"-vf","fps="+fps+",crop=400:48:590:740,format=gray","-f","rawvideo","-pix_fmt","gray","-"],{maxBuffer:220*1024*1024});
if(p.status!==0)throw Error(String(p.stderr||p.error));
const frameBytes=V.W*V.H,frames=p.stdout.length/frameBytes;
assert.ok(Number.isInteger(frames));const observations=[];
for(let i=0;i<frames;i++)observations.push(V.inspect(p.stdout.subarray(i*frameBytes,(i+1)*frameBytes)));
const expected=[["白堊的爪牙",52],["蒼藍礦石塊",2],["白堊的尋常雜物",3],["遺物殘渣",20],["白堊的爪牙",66],["蒼藍輝礦石",2]];
function test(phase=0,adaptive=false){
 const tracker=new C.Tracker();let last=-Infinity,boost=-Infinity,sampled=0;
 for(let i=0;i<frames;i++){const at=i*1000/fps;if(at<phase)continue;const interval=adaptive?(tracker.current||at<boost?30:125):0;if(at-last<interval-1e-6)continue;last=at;sampled++;const o=observations[i];if(o.kind!=="other")boost=at+12000;tracker.observe(o,at)}
 tracker.stop();const all=tracker.events.flatMap(e=>e.messages),recorded=Array.from(all.filter(m=>m.status==="recorded"),m=>[m.value.name,m.value.qty]),unread=all.filter(m=>m.status!=="recorded").length,total=recorded.reduce((n,r)=>n+r[1],0);
 assert.deepEqual(recorded,expected);assert.equal(tracker.events.length,3);assert.equal(unread,0);assert.equal(total,145);
 return {phase,adaptive,sampled,groups:tracker.events.length,recorded,total,unread};
}
console.log(JSON.stringify({sha,fps,frames,results:[test(),...Array.from({length:Math.ceil(125/(1000/fps))},(_,i)=>test(i*1000/fps,true))]},null,2));
