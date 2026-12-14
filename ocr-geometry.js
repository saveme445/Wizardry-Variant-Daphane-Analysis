/* Geometry-only reward segmentation. Contains no item name templates. */
(function(root){'use strict';
const TEMPLATES={"0":[161,0,10,20,"IiMyERMWaCPCqY4Y+dF/nRjz4awIeSIhEQ=="],"1":[180,0,10,20,"IiEREQETYxE6QRKUESlBEZQRGlAUhhEQEQ=="],"2":[170,0,10,20,"IiEREBEVqRFV9BEMQROxEZMAeVQ93UEAAQ=="],"3":[208,0,10,20,"IiIiEAElmRM08xBKETvTER6DILdIWREREQ=="],"4":[170,0,10,20,"ESIiIhEhFRIUohJrITOyNltCI7MROTEREQ=="],"5":[170,0,10,20,"IiIhEAESmkA2UgmBAJ/jAC2xQIkpSCERIQ=="],"6":[170,0,10,20,"IiISIQEiNTFbUS2TJvfHjybl42wHaDEhEQ=="],"8":[180,0,10,20,"IiESEAEDRCKSRSp1IGqCJjqFYVkmNkEREQ=="],"9":[180,0,10,20,"IiESAREUVSORZVkWk5V5EzhhE3ISQgEREQ=="],"prefix":[0,0,56,20,"ESESERERIiIhERESIRIliGpaYhiYlZoRRVRFogjVq6lBS2rEnBIjMzuiKsPq6ZFW3LOMARITdhEU2ufpYCyHhXwRIhqwIhf46Nlxf2ZWuVEiGqESRcionGE7VlTnQiIaoREhxUiMIBtDtNMSIgqxEinDO+yRG0E44xEifpEREjNDEzElIBNhESE2EiI="],"times":[155,0,12,20,"IiEiIiISIiIiAhAhKoihFP8xCN1wFzNxESESIiIi"],"bang":[195,0,10,20,"IiIiExIm8SFfEiTBIikCIVARFQIFoCEREg=="],"currency-unit":[87,0,38,20,"EREiESIiIiIiIRA6QCEUVmJxIREoZTISZ4hohhEXYkmDCHmWaTE1U3ZGQYeZR5YRMzlEQRVElzVREzOUdBE5N3R0ERc5OCISkWU5MhFThSUyNgZSUhIiMiIxERAyERE="],"gold-4":[57,0,10,20,"IRERERESFSEVkhJ6ITSSRWtCNqMRWCEREA=="],"gold-6":[67,0,10,20,"ERERERERMxFWIDhCFYaTdxd1cYUWVyEREQ=="],"gold-8":[77,0,10,20,"EREREREURBOBc0pWIXpyREpWIZc0RjEREQ=="],"gold-1":[57,0,10,20,"MzMzISMjUyI6IiOiIjoiI6IiKjIjhAIRIQ=="],"gold-0":[83,0,10,20,"MyIiIREURRNxdHcHiHFpdxaTgXYWRSIREg=="],"comma":[67,0,6,20,"IiIiIiIiIiIiIiJjKkFC"],"bang-snow-a":[166,0,10,20,"MzNDIiMyojIqEjKRIyUkMkJDExMzgTIiIw=="],"bang-snow-b":[326,0,10,20,"MiIiIiIioiIqISGSIhUSIVEiBBIhgiIiIg=="],"bang-snow-c":[137,0,10,20,"MzNDIiQyoyMaMjGCMxUjMkIzFCMxgyIRIg=="],"bang-snow-d":[326,0,10,20,"QzMzIiMyoiIaIjGCMxYjQUIzFBMiciMiIw=="],"times-snow":[325,0,12,20,"MzMzMzMzMzMzIhEiFlVxE6oxJIhCJDJCISISMzMz"],"times-snow-b":[136,0,12,20,"RDREQzNEMzMzIhEiFlRyIpohJIhRJTJSMiISMzMz"],"digit-4-snow":[151,0,10,20,"RENEQzNEFSMjozJqMkOTNUtSM5UxOUIhEg=="],"digit-2-snow":[302,0,10,20,"MzMzIRIjZzIkpiIIYzJzMUMRVzMXiUEREg=="]};
const W=620,H=48, PREFIX_MIN=.94, NAME_MIN=.94, DIGIT_MIN=.94, SYMBOL_MIN=.90, NAME_MARGIN=.10,DIGIT_MARGIN=.12;
const model=Object.fromEntries(Object.entries(TEMPLATES).map(([k,[x,y,w,h,b64]])=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),n=w*h/4,v=new Float32Array(n);let sum=0;for(let i=0;i<n;i++){v[i]=i%2?bytes[i>>1]&15:bytes[i>>1]>>4;sum+=v[i]}let sq=0;for(let i=0;i<n;i++){v[i]-=sum/n;sq+=v[i]*v[i]}const d=Math.sqrt(sq);for(let i=0;i<n;i++)v[i]/=d;return [k,{x,y,w,h,v}]}));
const digits=Object.keys(model).filter(k=>/^\d$/.test(k));
function ncc(a,t,x,y){if(x<0||y<0||x+t.w>W||y+t.h>H)return -1;let sum=0,sq=0,dot=0,i=0;for(let j=y;j<y+t.h;j+=2){let p=j*W+x;for(let k=0;k<t.w;k+=2,p+=2){const v=a[p]+a[p+1]+a[p+W]+a[p+W+1];sum+=v;sq+=v*v;dot+=v*t.v[i++]}}const d=sq-sum*sum/i;return d>1?dot/Math.sqrt(d):-1}
function align(a){let x=19,y=14,s=ncc(a,model.prefix,x,y);if(s>=.97)return{x,y,s};for(let dy=-6;dy<=6;dy+=2)for(let dx=-8;dx<=8;dx+=2){if(!dx&&!dy)continue;const q=ncc(a,model.prefix,19+dx,14+dy);if(q>s){s=q;x=19+dx;y=14+dy}}if(s>.70){const bx=x,by=y;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const q=ncc(a,model.prefix,bx+dx,by+dy);if(q>s){s=q;x=bx+dx;y=by+dy}}}return{x,y,s}}
function top(a,keys,x,y){let first={k:null,s:-1},second=-1;for(const k of keys){const s=ncc(a,model[k],x,y);if(s>first.s){second=first.s;first={k,s}}else if(s>second)second=s}return {...first,margin:first.s-second}}
const variants=Object.fromEntries(["bang","times",...digits.map(k=>"digit-"+k)].map(k=>[k,Object.keys(model).filter(v=>v.startsWith(k+"-"))]));
function symbolScore(a,k,x,y){return Math.max(ncc(a,model[k],x,y),...(variants[k]||[]).map(v=>ncc(a,model[v],x,y)))}
function digitScore(a,k,x,y){return Math.max(ncc(a,model[k],x,y),...(variants["digit-"+k]||[]).map(v=>ncc(a,model[v],x,y)))}
function bangScore(a,x,y){return Math.max(...[-1,0,1].map(dx=>symbolScore(a,"bang",x+dx,y)))}
function symbols(a,x,y,n){let best=null;for(const shift of (n>=8?[-1,0,1]:[0])){const q=x+170+(n-5)*19+shift,m=symbolScore(a,"times",q-15,y);if(m<SYMBOL_MIN)continue;for(let d=1;d<=6;d++){const end=q+d*10+5,b=ending(a,end,y);if(b>=SYMBOL_MIN&&(!best||Math.min(b,m)>Math.min(best.b,best.m)))best={q,d,b,m,end:end+30,n}}}return best}
function ending(a,x,y){return Math.min(bangScore(a,x,y),bangScore(a,x+19,y))}
function quantity(a,x,y,d,gold=false){const ds=Array.from({length:d},(_,i)=>{if(!gold){const q=digits.map(k=>({k,s:digitScore(a,k,x+10*i,y)})).sort((a,b)=>b.s-a.s);return {...q[0],margin:q[0].s-q[1].s}}const scores=digits.map(k=>({k,s:Math.max(ncc(a,model[k],x+10*i,y),model["gold-"+k]?ncc(a,model["gold-"+k],x+10*i,y):-1)})).sort((a,b)=>b.s-a.s);return {...scores[0],margin:scores[0].s-scores[1].s}});const qty=Number(ds.map(z=>z.k).join(''));return ds.every(z=>z.s>=DIGIT_MIN&&z.margin>=DIGIT_MARGIN)&&qty>0&&qty<=999999&&ds[0].k!=='0'?{qty,s:Math.min(...ds.map(z=>z.s))}:null}
function goldQuantity(a,x,y,d,comma){const ds=[];for(let i=0;i<d;i++){const pos=x+10*i+(comma&&i>=d-3?6:0);const scores=digits.map(k=>({k,s:Math.max(ncc(a,model[k],pos,y),model["gold-"+k]?ncc(a,model["gold-"+k],pos,y):-1)})).sort((a,b)=>b.s-a.s);ds.push({...scores[0],margin:scores[0].s-scores[1].s})}const qty=Number(ds.map(z=>z.k).join(""));return ds.every(z=>z.s>=DIGIT_MIN&&z.margin>=DIGIT_MARGIN)&&ds[0].k!=="0"&&qty>0&&qty<=999999?{qty,s:Math.min(...ds.map(z=>z.s))}:null}
function goldGrammar(a,x,y,s){
 const q=x+57;for(let d=1;d<=6;d++)for(const comma of (d>=4?[true,false]:[false])){if(comma&&(!model.comma||ncc(a,model.comma,q+10*(d-3),y)<.90))continue;const w=d*10+(comma?6:0),u=q+w,unit=ncc(a,model["currency-unit"],u,y),b=ending(a,u+42,y);if(unit<NAME_MIN||b<SYMBOL_MIN)continue;const v=goldQuantity(a,q,y,d,comma);
 if(v)return{known:{name:"金幣",qty:v.qty,category:"currency",method:"game-template",confidence:Math.round(100*Math.min(s,unit,b,v.s))}};
 return{parts:{nameX:u,nameW:38,qtyX:q,qtyW:w,digits:d,comma,y,h:20,end:u+71},nameHint:"金幣"};
 }return null;
}

function geometry(a,nextLine){
 if(a.length!==W*H)return null;const {x,y,s}=align(a);if(s<PREFIX_MIN)return null;
 const gold=goldGrammar(a,x,y,s);if(gold){if(gold.known)return{kind:"currency",qty:gold.known.qty,score:gold.known.confidence/100};return{kind:"currency",qty:null,parts:gold.parts}}
 const explicit=new Map(),implicit=new Map(),wraps=new Map();
 const keep=(map,k,z)=>{if(!map.has(k)||z.score>map.get(k).score)map.set(k,z)};
 for(let n=1;n<=24;n++){
 for(const shift of(n>=8?[-1,0,1]:[0])){const q=x+170+(n-5)*19+shift,m=symbolScore(a,"times",q-15,y);if(m<SYMBOL_MIN)continue;
 for(let d=1;d<=6;d++){const end=q+d*10+5,b=ending(a,end,y),one=bangScore(a,end,y),parts={nameX:x+57,nameW:n*19,qtyX:q,qtyW:d*10,digits:d,y,h:20};
 if(b>=SYMBOL_MIN)keep(explicit,n+":"+d,{parts,score:Math.min(m,b)});
 if(n>=12&&end>=365&&one>=.94&&bangScore(a,end+19,y)<SYMBOL_MIN)keep(wraps,n+":"+d,{parts,score:Math.min(m,one),wrapped:true});
 }}
 const b=ending(a,x+57+19*n+4,y);if(b>=SYMBOL_MIN)keep(implicit,String(n),{parts:{nameX:x+57,nameW:n*19,qtyX:0,qtyW:0,digits:0,y,h:20},score:b});
 }
 let candidates=explicit.size?explicit:implicit;
 if(!candidates.size&&wraps.size===1&&nextLine?.length===W*H){let best=-1,bx=0,by=0;for(let dx=4;dx<=6;dx++)for(let dy=-2;dy<=2;dy++){const xx=x+dx,yy=y+dy,q=ncc(nextLine,model.bang,xx,yy);if(q>best){best=q;bx=xx;by=yy}}let peak=0,extra=0;for(let j=by;j<by+20;j++){for(let i=bx;i<bx+10;i++)peak=Math.max(peak,nextLine[j*W+i]);for(let i=bx+15;i<Math.min(W,bx+320);i++)if(nextLine[j*W+i]>125)extra++}if(best>=.92&&peak>=150&&extra<=4)candidates=wraps}
 if(candidates.size!==1)return null;const z=[...candidates.values()][0],p=z.parts,v=p.digits?quantity(a,p.qtyX,y,p.digits):{qty:1,s:1};return{kind:"item",qty:v?.qty??null,parts:p,wrapped:!!z.wrapped,score:Math.min(s,z.score,v?.s??1)};
}
root.DaphneOCRGeometry={geometry,W,H};
})(globalThis);
