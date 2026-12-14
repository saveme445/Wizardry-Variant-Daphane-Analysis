/* Offline unit test. Run locally: node tests/open-vocabulary.mjs. No GitHub Actions. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";
const ctx=createContext({atob});
runInContext(readFileSync(new URL("../chest-core.js",import.meta.url),"utf8"),ctx);
const C=ctx.DaphneChest,unknown="全新試驗道具";
const at=(name,qty,frame,conf=91,valid=true)=>({text:"獲得了"+name+"x"+qty+"!!",frame,conf,valid,nameRaw:name,qtyRaw:String(qty)});
const accept=C.ocrDecision([at(unknown,3,0),at(unknown,3,1)]);
assert.equal(accept.value.name,unknown);assert.equal(accept.value.qty,3);
for(const readings of [[at(unknown,3,0),at(unknown,3,0)],[at(unknown,3,0),at(unknown,4,1)],[at("雪光石片",3,0),at("雪光礦石",3,1)],[at(unknown,3,0,79),at(unknown,3,1,99)],[at(unknown,3,0,99,false),at(unknown,3,1,99)]])assert.equal(C.ocrDecision(readings).value,null);
const t=new C.Tracker({map:"行程4"});t.captureMode="live";
function add(name,qty,time){const m=t.newMessage(time);m.status="ocr_pending";t.resolveAttempts(m.id,[at(name,qty,0),at(name,qty,1)]);return m}
t.newChest(100);const m=add(unknown,3,100);assert.equal(m.status,"recorded");assert.equal(m.ocrAttempts.length,2);t.close(200);
t.nextRun("R002","行程5");t.newChest(3700000);add(unknown,5,3700000);
const u=t.newMessage(3700100);u.status="ocr_pending";t.resolveAttempts(u.id,[at("雪光石片",3,0),at("雪光礦石",3,1)]);assert.equal(u.status,"unread");assert.equal(u.reviewCandidates.length,2);assert.equal(u.ocrAttempts.length,2);
add("金幣",600,3700200);t.close(3700300);
const spans=[{map:"行程4",mode:"live",run:"R001",start:0,end:3600000},{map:"行程5",mode:"live",run:"R002",start:3600000,end:5400000},{map:"行程6",mode:"live",run:"R003",start:5400000,end:9000000}];
const rows=C.mapDistribution(t.events,spans);
assert.equal(rows[0].itemsPerHour,3);assert.equal(rows[1].itemsPerHour,10);assert.equal(rows[1].goldPerHour,1200);assert.equal(rows[1].unread,1);assert.equal(rows[2].itemsPerHour,0);
assert.ok(C.mapDistribution(t.events,[]).every(r=>r.itemsPerHour===null));
assert.equal(C.mapDistribution(t.events,[{...spans[0],start:500},...spans.slice(1)])[0].itemsPerHour,null);
const mixed=C.mapDistribution(t.events.concat([{...t.events[0],captureMode:"file"}]),spans);assert.equal(mixed.find(r=>r.mode==="file").itemsPerHour,null);
console.log("open vocabulary, raw evidence, conflict rejection, per-map counts, zero-loot exposure and live/replay isolation: PASS");
