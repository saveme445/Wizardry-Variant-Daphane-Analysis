/* Run locally: node tests/ocr-geometry.mjs /path/to/Daphne_OCR_40events_80frames.json
 * Requires ffmpeg. Private fixture is not committed. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createContext,runInContext} from "node:vm";
const ctx=createContext({atob});
for(const name of ["ocr-geometry.js","ocr-lab-core.js"])runInContext(readFileSync(new URL("../"+name,import.meta.url),"utf8"),ctx);
const G=ctx.DaphneOCRGeometry,L=ctx.DaphneOCRLab;
const pack=JSON.parse(readFileSync(process.argv[2],"utf8"));
assert.ok(L.validatePack(pack));assert.equal(pack.samples.length,80);
let count=0,numeric=0;
for(const s of pack.samples){
 const png=Buffer.from(s.png.split(",")[1],"base64");
 const p=spawnSync("ffmpeg",["-v","error","-i","pipe:0","-frames:v","1","-f","rawvideo","-pix_fmt","gray","-threads","1","pipe:1"],{input:png,maxBuffer:620*72*2});
 assert.equal(p.status,0);assert.equal(p.stdout.length,620*72);
 const b=p.stdout,g=G.geometry(b.subarray(0,620*48),b.subarray(620*24,620*72));
 assert.ok(g,s.id+":"+s.frame);assert.equal(g.qty,s.expected.qty);
 if(s.expected.name==="金幣")assert.equal(g.kind,"currency");else{assert.equal(g.kind,"item");assert.equal(g.parts.nameW/19,Array.from(s.expected.name).length);assert.equal(g.parts.digits,s.expected.qty===1?0:String(s.expected.qty).length)}
 if(g.wrapped){assert.equal(G.geometry(b.subarray(0,620*48),new Uint8Array(620*48)),null)}
 count++;numeric++;
}
assert.equal(count,80);assert.equal(numeric,80);
const g={kind:"item",qty:2,parts:{nameW:76,digits:1}};
assert.equal(L.geometryCandidate("獲得了雪光石片×21！",g,s=>s),"獲得了雪光石片x2!!");
assert.equal(L.geometryCandidate("雪光石片",g,s=>s,true),"獲得了雪光石片x2!!");
assert.equal(L.geometryCandidate("雪光石",g,s=>s,true),null);
assert.equal(L.geometryCandidate("雪光石片",{...g,qty:null},s=>s,true),null);
console.log({geometry:count,numeric,candidateChecks:"PASS"});
