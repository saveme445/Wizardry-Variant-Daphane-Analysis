/* Offline, no GitHub Actions or network. Requires Node 18+ and ffmpeg. */
import {readFileSync} from "node:fs";
import {spawn} from "node:child_process";
import {createContext,runInContext} from "node:vm";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const video=process.argv[2],fps=Number(process.argv[3]||30);
if(!video||![15,30].includes(fps))throw Error("usage: node tests/reward-vision-regression.mjs <original.webm> [15|30]");
const sha=createHash("sha256").update(readFileSync(video)).digest("hex");
const fixtures={
"00109f2fd4ed35433343bb831771935cdb7289617d2cf3a91e33a8c8b56a3822":{expected:[["白堊的爪牙",52],["蒼藍礦石塊",2],["白堊的尋常雜物",3],["遺物殘渣",20],["白堊的爪牙",66],["蒼藍輝礦石",2]],groups:3,items:145,gold:0},
"c9eb4aa52e555247a0066548187d0865cab3dbf48c762c751a9f2dfd0a052be8":{expected:[["奈落蟲幼蟲",1],["白堊的爪牙",58],["蒼藍輝礦石",2],["白堊的雜物",2],["白堊的爪牙",63],["蒼藍礦石塊",2],["白堊的雜物",3],["奈落蟲幼蟲",1],["白堊的爪牙",61],["金幣",468],["白堊的爪牙",49],["蒼藍輝礦石",2]],groups:6,items:244,gold:468},
"c664b51daa1db626f65303bfea982a90a44047113fa09d80ef44dec9985ba816":{"expected":[["雪光石片",4],["豪雪地帶的扭曲一縷輕防具雜物",2],["雪兇鳥羽冠",1],["雪光石片",1],["豪雪地帶的扭曲一縷輕武器雜物",1],["雪光礦石",1],["雪光石片",2],["雪光礦石",2],["豪雪地帶的扭曲一縷中防具雜物",1],["雪兇鳥羽冠",1],["雪光石片",2],["豪雪地帶的一縷重防具雜物",1],["金幣",1101],["金幣",1100],["豪雪地帶的一縷重武器雜物",2],["雪光石片",2],["治癒秘藥",1],["雪光石片",1],["豪雪地帶的扭曲一縷飾品雜物",1],["雪兔肉塊",1],["雪光石片",1],["豪雪地帶的一縷雜物",1]],"groups":11,"items":29,"gold":2201,"unread":0}};
const fixture=fixtures[sha];assert.ok(fixture,"Unrecognized private fixture");
const context=createContext({atob});
for(const f of ["chest-core.js","snow-templates.js","reward-vision.js"])runInContext(readFileSync(new URL("../"+f,import.meta.url),"utf8"),context,{filename:f});
const C=context.DaphneChest,V=context.DaphneRewardVision;
const p=spawn("ffmpeg",["-hide_banner","-loglevel","error","-i",video,"-vf","fps="+fps+",crop=620:72:590:740,format=gray","-f","rawvideo","-pix_fmt","gray","-threads","1","-"],{stdio:["ignore","pipe","inherit"]});
const done=new Promise((resolve,reject)=>{p.once("error",reject);p.once("close",resolve)});
const frameBytes=V.W*72,observations=[];let pending=Buffer.alloc(0),wrapChecks=0;
for await(const chunk of p.stdout){pending=Buffer.concat([pending,chunk]);while(pending.length>=frameBytes){const a=pending.subarray(0,frameBytes);pending=pending.subarray(frameBytes);const base=V.inspect(a.subarray(0,V.W*V.H)),next=a.subarray(V.W*24,V.W*72),o=V.confirmWrapped(base,next);
 if(o.known?.wrapped){assert.equal(V.confirmWrapped(base,new Uint8Array(V.W*V.H)).kind,"complete");wrapChecks++}
 if(o.kind==="complete"&&!o.reviewOnly)o.snapshot=()=>({offlinePlaceholder:true});observations.push(o)}}
assert.equal(await done,0);assert.equal(pending.length,0);const frames=observations.length;
if(fixture.items===29)assert.ok(wrapChecks>0);
const expected=fixture.expected;
function test(phase=0,adaptive=false){
 const tracker=new C.Tracker();let last=-Infinity,boost=-Infinity,sampled=0;
 for(let i=0;i<frames;i++){const at=i*1000/fps;if(at<phase)continue;const interval=adaptive?(tracker.current||at<boost?30:125):0;if(at-last<interval-1e-6)continue;last=at;sampled++;const o=observations[i];if(o.kind!=="other")boost=at+12000;tracker.observe(o,at)}
 tracker.stop();const all=tracker.events.flatMap(e=>e.messages),recorded=Array.from(all.filter(m=>m.status==="recorded"),m=>[m.value.name,m.value.qty]),unread=all.filter(m=>m.status!=="recorded").length,pivot=C.pivot(tracker.events),total=Object.values(pivot.totals).reduce((n,q)=>n+q,0);
 assert.deepEqual(recorded,expected);assert.equal(tracker.events.length,fixture.groups);assert.equal(unread,fixture.unread||0);if(fixture.review){const r=all.filter(m=>m.reviewCandidate).map(m=>[m.reviewCandidate.name,m.reviewCandidate.qty]);assert.deepEqual(Array.from(r),[fixture.review]);}assert.equal(total,fixture.items);assert.equal(pivot.gold,fixture.gold);
 return {phase,adaptive,sampled,groups:tracker.events.length,recorded,total,gold:pivot.gold,unread};
}
console.log(JSON.stringify({sha,fps,frames,wrapChecks,results:[test(),...Array.from({length:Math.ceil(125/(1000/fps))},(_,i)=>test(i*1000/fps,true))]},null,2));
