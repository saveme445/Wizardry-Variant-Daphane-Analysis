// Selected reward-line masks from original gameplay (2x2 pooled; no screenshots).
const rows=[[62.4,"0 55cb4030c0782401806 371a4021887c6596008000441806 2f8e400308a659960c8000c01806 3f1a408318bc51960da0c0c80804 3f18c083183857960180c0ce0004 3d88c083083051968381e0c6 118a408318305116c48000c2 3388c18318325326418000c00804 00088"],[62.6,"0 55cb4030c0782403806 371a4031883c7597008000461806 6f8e400318a65d960c8000c01804 3f1a608308bc59960da1e0c80804 3f18c083183857960180c0ce0004 7d88c083083051168381e2c60004 118a408318345136c68000c2 3388c18318325326418000d00804 00088000000002"],[63.2,"0 55cb4031bc7a22004 371a4030f0685d0400030603 7f8e4000f0e84d0c00018601 3f1a60819cb8fd8c82810601 3f18c08118e0f9188383 7d88c08110a4ef3883818 118a408398bc770882018 3388c18398be450880000601 00088"],[65,"0 55cb4030c07c2401854271a 371a4031887c75818d62d3a400102018 7f8e400318a65d8198e753fc00182018 3f1a608308bc598ac647f09c3c18201 3f18c0831838579ac5c3d1bc18182 7d88c08308305131cd6773d43c182 118a4083183451090967d09424 3388c1831832530b0942588c00082 00008000000000010102"],[145.2,"0 55cb4030c07c2403806 371a4031887c7597008000401806 6f8e400318a65d960c8000d20804 3f1a608308bc51960da1e0d20804 3f18c083183857960180c0da0004 3d88c083083051168381e2c2 118a408318345136c68000c6 3388c18318325326418000c00804 00088000000002"],[148.4,"0 55cb4031bc7a22004 371a4030f0685d040100c 3f8e4000f0e84d0c0100c 3f1a60839cb8fd0c8100c 3f18c08118e0f918c 3d88c08110c46f188 118a408398bc77088 3388c18398be45088100c 00088"],[193,"0 55cb4030c04a0811094 371a4030c8782b110d60008300c 7f8e400198942b3d4d4000c100c 3f1a60813db47f394de1e041008 3f18c080008c22194440c080008 7d88c08161b67f2f4fe1e08 118a408368b677364fe001 3388c180e8b67f06cff003c1008 00088000402"],[207.4,"0 55cb4030c07c2403806 371a4031887c7597 6f8e400318a65d96 3f1a608308bc59960da1e 3f18c083183857960180c 7d88c083083053168381e 118a408318345136c68 3388c18318325326418 00008"]];

function run(C){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const s=Object.fromEntries(rows.map(([t,rr])=>{const rr1=rr.split(" ");assert(rr1.length===10&&rr1.every(x=>x.length<=35),"fixture dimensions");const a=C.decode(rr1.map(x=>x.padEnd(35,"0")).join(""),1400),roi=new Uint8Array(310*23);for(let y=0;y<10;y++)roi.set(a.slice(y*140,y*140+140),(y+6)*310+6);return [t,C.inspect(roi)]}));
 const t=new C.Tracker();t.captureMode="file";const add=(sec,o)=>t.observe(o,Math.round(sec*1000));
 add(58.8,{kind:"trap"});add(62.2,{kind:"other"});add(62.4,s[62.4]);add(62.6,s[62.6]);add(63.2,s[63.2]);add(65,s[65]);add(65.5,s[65]);add(67.3,{kind:"other"});
 add(140.8,{kind:"trap"});add(144.4,{kind:"other"});add(145.2,s[145.2]);add(146,s[145.2]);add(147.5,s[145.2]);add(148.4,s[148.4]);add(150,s[148.4]);add(151.7,{kind:"other"});
 add(189,{kind:"trap"});add(192.8,{kind:"other"});add(193,s[193]);add(194.8,{kind:"other"});add(203.4,{kind:"trap"});add(206.8,{kind:"other"});add(207.4,s[207.4]);t.stop(207500);
 const p=C.pivot(t.events);
 const results={kinds:Object.entries(s).map(([k,o])=>[k,o.kind,o.known?.name,o.known?.qty]),rows:p.rows.map(r=>({id:r.id,items:r.items,unknown:r.unknown,status:r.status})),totals:p.totals};
 return results;
}
function extra(C){const a=(v,m)=>{if(!v)throw Error(m)};
 a(C.parseReward("獲得了新物品 ×12！！",true)?.qty===12,"qty");
 a(C.parseReward("獲得了新物品！！",true)?.qty===1,"unit");
 a(!C.parseReward("獲得了新物品 ×",true),"partial");
 a(!C.parseReward("獲得了新物品！！",false),"visual partial");
 const mask=new Uint8Array(3000).fill(0);mask[1]=1;const o={kind:"complete",mask,width:111,snapshot:{test:true}};let jobs=[];
 const u=new C.Tracker({onOCR:j=>jobs.push(j)});u.observe({kind:"trap"},100);u.observe(o,200);u.observe(o,400);u.observe({kind:"other"},2200);a(jobs.length===1,"dedup OCR");u.resolve(jobs[0].id,"獲得了新物品 ×12！！",82);a(C.pivot(u.events).totals["新物品"]===12,"new column");
 jobs=[];const w=new C.Tracker({onOCR:j=>jobs.push(j)});w.observe(o,100);w.stop(200);w.resolve(jobs[0].id,"OCR failed",3);a(C.pivot(w.events).rows[0].unknown===1,"unread retained");return 7;
}
function verify(r){if(r.rows.length!==4||r.totals["白堊的爪牙"]!==94||r.totals["蒼藍礦石"]!==4||r.totals["白堊的尋常雜物"]!==3||r.totals["奈落蟲幼蟲"]!==2||r.rows[3].unknown!==1)throw Error("regression: "+JSON.stringify(r))}


function adaptive(C){
 const a=(x,m)=>{if(!x)throw Error(m)};
 a(C.samplingInterval(0,0,false)===125,"idle interval");
 a(C.samplingInterval(10,12000,false)===30,"chest burst");
 a(C.samplingInterval(13000,12000,true)===30,"active reward burst");
 a(C.samplingInterval(13000,12000,false)===125,"return to idle");
 let snapshots=0,jobs=[];const t=new C.Tracker({onOCR:j=>jobs.push(j)}),mask=new Uint8Array(3000);mask[0]=1;
 const o={kind:"complete",mask,width:40,snapshot:()=>{snapshots++;return {test:true}}};
 t.observe(o,100);for(let i=1;i<=20;i++)t.observe(o,100+i*33);t.observe({kind:"other"},2500);
 a(snapshots===1&&jobs.length===1,"21 repeated fast frames retain one snapshot and one OCR job");
 const names=["蒼藍礦石塊","蒼藍輝礦石","白堊的扭曲雜物","白堊的妖異雜物"],qty=[7,2,4,3];
 a(names.every((name,i)=>C.parseReward("獲得了"+name+" ×"+qty[i]+"！！",true)?.name===name),"distinct inventory item names");
 return 6;
}


function itemTotals(C){
 const m=(name,qty,status="recorded")=>({status,value:{name,qty}});
 const es=[{map:"白堊狼穴 B2F",messages:[m("XX雜物",2),m("XXA雜物",99,"unread")]},{map:"白堊狼穴 B3F",messages:[m("XX雜物",3),m("XXA雜物",15)]},{map:"白堊狼穴 B3F",messages:[m("XXA雜物",1)]}];
 const x=C.itemSummary(es),y=C.itemSummary(es.slice(1));
 if(x[0].qty!==5||x[0].locations.length!==2||x[1].qty!==16||x[1].locations.length!==1||y[0].qty!==3||C.itemSummary([]).length)throw Error("item summary regression");
 return 6;
}

if(typeof module!=="undefined"&&require.main===module){require("../chest-core.js");const r=run(globalThis.DaphneChest);verify(r);console.log(JSON.stringify({...r,extra:extra(globalThis.DaphneChest),adaptive:adaptive(globalThis.DaphneChest),itemTotals:itemTotals(globalThis.DaphneChest)},null,2))}
