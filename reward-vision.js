/* Fixed-font reward recognition: canonical 620x48 luminance ROI. */
(function(root){
'use strict';
const TEMPLATES={"0":[161,0,10,20,"IiMyERMWaCPCqY4Y+dF/nRjz4awIeSIhEQ=="],"1":[180,0,10,20,"IiEREQETYxE6QRKUESlBEZQRGlAUhhEQEQ=="],"2":[170,0,10,20,"IiEREBEVqRFV9BEMQROxEZMAeVQ93UEAAQ=="],"3":[208,0,10,20,"IiIiEAElmRM08xBKETvTER6DILdIWREREQ=="],"4":[170,0,10,20,"ESIiIhEhFRIUohJrITOyNltCI7MROTEREQ=="],"5":[170,0,10,20,"IiIhEAESmkA2UgmBAJ/jAC2xQIkpSCERIQ=="],"6":[170,0,10,20,"IiISIQEiNTFbUS2TJvfHjybl42wHaDEhEQ=="],"8":[180,0,10,20,"IiESEAEDRCKSRSp1IGqCJjqFYVkmNkEREQ=="],"9":[180,0,10,20,"IiESAREUVSORZVkWk5V5EzhhE3ISQgEREQ=="],"prefix":[0,0,56,20,"ESESERERIiIhERESIRIliGpaYhiYlZoRRVRFogjVq6lBS2rEnBIjMzuiKsPq6ZFW3LOMARITdhEU2ufpYCyHhXwRIhqwIhf46Nlxf2ZWuVEiGqESRcionGE7VlTnQiIaoREhxUiMIBtDtNMSIgqxEinDO+yRG0E44xEifpEREjNDEzElIBNhESE2EiI="],"白堊的爪牙":[57,0,96,20,"IiIxMjIiERESEiIhIhERIhERIRIhIRIjEgiRESE2eHeHESoxxQEiERWrIiVmZosiFHhkaRI3ipuFE5iExYYRlpyFIiODPEMiF8EhbRI8dTXHBcPKUpkRtIs0EhehLDIiF8AAXRE7iom1BcHIUZgRw3s2EhqTjnlSF8VVjRE0e5lXFcSzmKcSwnoIEhIm70IiF9ERXSEyObNkBcGiNbcD0YsbMiBNfDIiF8MzfREkOsN2FdTDAdYXoIwJsRalPDIiF8MzfRIiKJI4NLKiStQIQHsE5EYjriIiIzERJBFDMzMzIhEQFUETETMRQhERVRES"],"蒼藍礦石塊":[57,0,96,20,"IRMSIRIhIiMREiERIRERERERERMhEhIiNW1ZqHJDmGxZMSdRaRQSIRElgRtRSRISI0upciJFmXwzE7aYmJYTNrVEUitoiloyECqrgyBZmHxFE6J4ubUSGZAAEV2sa1oiFcmI3nBaa5ZDFcqoqJYSPXRIMSxJe2sxJcZVyBBbm3RVGMqad5YBn0IsQRtZy6ohE8dmxgFKdkSDBqqpq8cXniALMCyVyLohFupEmQEbipjFFLummaUSTkIrMIpSptlxGIszmgI7iofHI3N1lZQRPVRMMTEoU8mhIyQiQxIzMzMzIRM0ICQRFBETESEzETUx"],"白堊的尋常雜物":[57,0,134,20,"IiIiMiIiEREiEiERMREiIRESIiIRMiIiIhEREREiERESIRF4ERITZ3Z4cROzG0ABFFVJoiInLFlBEZVImBE4oaQRESR5ZGghJ4qbdROXhcV2E1VEjXEmlrenYmiJyKcoy1pUdBF7ESbBE8dUXHBMK5YZkCZneaIGmFWJhBiInY0xmsm8vWEXwAFcESqJeaUGwrhRmANqaltSMpY3shJ4ifnXJmpoqrQhfFVIwRNHuZZxTEtJenE5tbemESmLmTElmZ2NUWnViYtCF8ABXBEiKbN1FcGyNacYpUfasyqF1poRXcTJ6TnLWLWzEHwyN8ECNJtXUF1MMR1RNKRNZCG3LVmBGKmtjTEms3c8MRizRHshIziTODSykknjERhn4xIpQsWVE0h0uLlBWiVK0hEjERJBIzIjMzIRAQBEERIBNRIiERUBERFDFSERI0ERQxE="],"遺物殘渣":[57,0,76,20,"IREiIiIjMSMzMzIjIiMzIiIhEhhlfJkhS4KyIiRViIhSJqEGk1IWiaybMb2mtEcit1fIsiN1f+pyIkqbq5O8y9u9IsiCvnMrU526sjnIt40ja6W6rBS4yIrYF5iHiMIXmMZsMW3Eq3sWzJiolRRy1kxRGKjHfDKuiYxLJU54x9QZotU8USq2pUphKZOVWiFpE96UCaLVTEGITMq8wgmCVckTghWtyRqDYzaTIhE1RDIUQRFSJCFDEVQUQ0RDMg=="],"蒼藍輝礦石":[57,0,96,20,"IiIiIiIiIiIREiIiMzMzMzMiM0MyIRIiNX1IuZJDqG5aQ1glRlciVzKkQjIhMzhiJGu6giJHqn1FJomIepcnlLe5kzRLkzUyIUrdhSBaqIxEJLyHnaUacriagxJMUSESJtl674BcfLdUJLyJvaUcp7iagxKcQ4YiFNhm2SBcq5NUJLxrvcU8qbpooxb5MpoSFNhm1wBadkV0JLxrvcU8qbzdwTjWAGoSFutEqhEbjJvVFbuHfIYLuoursTK5E5oCGJtDqRI6aZnXJllAWiEXOEiWoRGIQ5oSEiQjQhIzMzMiISIhNRIiEzUhYiJTETIS"],"times":[155,0,12,20,"IiEiIiISIiIiAhAhKoihFP8xCN1wFzNxESESIiIi"],"bang":[195,0,10,20,"IiIiExIm8SFfEiTBIikCIVARFQIFoCEREg=="],"白堊的雜物":[57,0,96,20,"EREREREhERAREREhIiIiERIhEiIiEREiEQVhEREkZlZlECghgxEhUzRlASSBhAERE2dSVhEkaHhjAmVTk2QUZXdmUUiThDUxFYIhWRApVCWVBJGHQXYWdmlIMVeWeYlhFZAASREoZ1eDBJGGMXYUV2pYYkOEaJhBFZRDeRAjWGdFFJODZnYSaFhYMUakZngxFZAASREhFoNTFJGCJIUUqDdpcliDVzgxFZIiWREjN4NUBJOCEZQWh2hIMRNyRRghFYIiWREiFnI2I4FiN6ITVidXYxNxRHghEzERExIiIiIjEREREzERIwMgARIxETIR"],"奈落蟲幼蟲":[57,0,96,20,"EREiIRESERERERESIiIiIiIiIiIiIREiAASBAhERcyg0ISMoMyEhZBKCERIzgzISE0hzVjE0dXg0EDhZV2EShCSkQRWEloUSEVcjhCEXYoRzETdJWEAGaFSWsgRjlYQRFFQ1WWFFR2aTEVd4Z4EYiSKDshd2hHYREyIzRiA2RFmFIUljSGITdRRzkhSENJYREVSFUhFIV2SHIol1eHQUZlZTkSd3eIchFIJ1NyApKGKGAmmEWIMYZHgkgSaIV5ghFiSUFjApJ2OWA2l2eHQSAXRJYSaHZ4cxERJREREUEzAyEzETIRIREyEUESMRIxER"],"currency-unit":[87,0,38,20,"EREiESIiIiIiIRA6QCEUVmJxIREoZTISZ4hohhEXYkmDCHmWaTE1U3ZGQYeZR5YRMzlEQRVElzVREzOUdBE5N3R0ERc5OCISkWU5MhFThSUyNgZSUhIiMiIxERAyERE="],"gold-4":[57,0,10,20,"IRERERESFSEVkhJ6ITSSRWtCNqMRWCEREA=="],"gold-6":[67,0,10,20,"ERERERERMxFWIDhCFYaTdxd1cYUWVyEREQ=="],"gold-8":[77,0,10,20,"EREREREURBOBc0pWIXpyREpWIZc0RjEREQ=="]};
Object.assign(TEMPLATES,root.DaphneSnowTemplates||{});
const W=620,H=48, PREFIX_MIN=.94, NAME_MIN=.94, DIGIT_MIN=.94, SYMBOL_MIN=.90, NAME_MARGIN=.10,DIGIT_MARGIN=.12;
const model=Object.fromEntries(Object.entries(TEMPLATES).map(([k,[x,y,w,h,b64]])=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),n=w*h/4,v=new Float32Array(n);let sum=0;for(let i=0;i<n;i++){v[i]=i%2?bytes[i>>1]&15:bytes[i>>1]>>4;sum+=v[i]}let sq=0;for(let i=0;i<n;i++){v[i]-=sum/n;sq+=v[i]*v[i]}const d=Math.sqrt(sq);for(let i=0;i<n;i++)v[i]/=d;return [k,{x,y,w,h,v}]}));
const names=Object.keys(model).filter(k=>/[^\x00-\x7f]/.test(k)),digits=Object.keys(model).filter(k=>/^\d$/.test(k));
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
// Re-normalize local character tiles independently to avoid a long shared prefix
// dominating the score of a single differing character.
function localChar(a,t,x,y,i){
 const lo=Math.ceil((19*i+2)/2),hi=Math.min(t.w/2,Math.floor((19*(i+1)-2)/2));if(hi<=lo||x+t.w>W)return -1;
 let n=0,sa=0,sb=0,aa=0,bb=0,ab=0;
 for(let j=0;j<t.h/2;j++)for(let c=lo;c<hi;c++){const p=(y+2*j)*W+x+2*c,v=a[p]+a[p+1]+a[p+W]+a[p+W+1],b=t.v[j*t.w/2+c];n++;sa+=v;sb+=b;aa+=v*v;bb+=b*b;ab+=v*b}
 const d=(aa-sa*sa/n)*(bb-sb*sb/n);return d>1e-10?(ab-sa*sb/n)/Math.sqrt(d):-1;
}
function nameMatch(a,x,y,n){
 const scores=names.filter(k=>k.length===n).map(k=>({k,s:ncc(a,model[k],x,y)})).sort((p,q)=>q.s-p.s),b=scores[0];
 if(!b||b.s<NAME_MIN)return null;
 // For long names, every visible glyph must agree, and every close same-length
 // competitor must be ruled out by its differing character tiles.
 if(n>=8&&Array.from(b.k,(_,i)=>localChar(a,model[b.k],x,y,i)).some(v=>v<.86))return null;
 for(const other of scores.slice(1)){if(b.s-other.s>=NAME_MARGIN)break;if(n<8)return null;const diff=Array.from(b.k,(_,i)=>i).filter(i=>b.k[i]!==other.k[i]);if(!diff.length||!diff.every(i=>localChar(a,model[b.k],x,y,i)>=.86&&localChar(a,model[b.k],x,y,i)-localChar(a,model[other.k],x,y,i)>=.12))return null}
 return b;
}
function goldQuantity(a,x,y,d,comma){const ds=[];for(let i=0;i<d;i++){const pos=x+10*i+(comma&&i>=d-3?6:0);const scores=digits.map(k=>({k,s:Math.max(ncc(a,model[k],pos,y),model["gold-"+k]?ncc(a,model["gold-"+k],pos,y):-1)})).sort((a,b)=>b.s-a.s);ds.push({...scores[0],margin:scores[0].s-scores[1].s})}const qty=Number(ds.map(z=>z.k).join(""));return ds.every(z=>z.s>=DIGIT_MIN&&z.margin>=DIGIT_MARGIN)&&ds[0].k!=="0"&&qty>0&&qty<=999999?{qty,s:Math.min(...ds.map(z=>z.s))}:null}
function goldGrammar(a,x,y,s){
 const q=x+57;for(let d=1;d<=6;d++)for(const comma of (d>=4?[true,false]:[false])){if(comma&&(!model.comma||ncc(a,model.comma,q+10*(d-3),y)<.90))continue;const w=d*10+(comma?6:0),u=q+w,unit=ncc(a,model["currency-unit"],u,y),b=ending(a,u+42,y);if(unit<NAME_MIN||b<SYMBOL_MIN)continue;const v=goldQuantity(a,q,y,d,comma);
 if(v)return{known:{name:"金幣",qty:v.qty,category:"currency",method:"game-template",confidence:Math.round(100*Math.min(s,unit,b,v.s))}};
 return{parts:{nameX:u,nameW:38,qtyX:q,qtyW:w,digits:d,comma,y,h:20,end:u+71},nameHint:"金幣"};
 }return null;
}
function mask(a,x,y){const m=new Uint8Array(3000);let width=0;for(let j=0;j<10;j++)for(let i=0;i<300&&x+2*i+1<W;i++){const p=(y+2*j)*W+x+2*i;const bit=Math.max(a[p],a[p+1],a[p+W],a[p+W+1])>125?1:0;m[j*300+i]=bit;if(bit)width=Math.max(width,i+1)}return {mask:m,width}}
function longReview(a,x,y,s){
 for(const n of [...new Set(names.filter(k=>k.length>=12).map(k=>k.length))]){
 const name=nameMatch(a,x+57,y,n);if(!name)continue;
 for(const shift of [-1,0,1]){const q=x+170+(n-5)*19+shift,m=symbolScore(a,"times",q-15,y);if(m<SYMBOL_MIN)continue;
 for(let d=1;d<=6;d++){const end=q+d*10+5,b=bangScore(a,end,y);if(end<365||b<.94||bangScore(a,end+19,y)>=SYMBOL_MIN)continue;const v=quantity(a,q,y,d);if(v)return {reviewOnly:true,candidateKnown:{name:name.k,qty:v.qty,method:"game-template",confidence:Math.round(100*Math.min(s,name.s,m,b,v.s))}}}
 }
 }return null;
}
// Unknown wrapped rewards: grammar only, no name-template requirement.
function wrappedGeometry(a,x,y){
 const candidates=new Map();for(let n=12;n<=24;n++)for(const shift of [-1,0,1]){const q=x+170+(n-5)*19+shift,m=symbolScore(a,"times",q-15,y);if(m<SYMBOL_MIN)continue;
 for(let d=1;d<=6;d++){const end=q+d*10+5,b=bangScore(a,end,y);if(end<365||b<.94||bangScore(a,end+19,y)>=SYMBOL_MIN)continue;const k=n+":"+d,score=Math.min(m,b),old=candidates.get(k);if(!old||score>old.score)candidates.set(k,{score,parts:{nameX:x+57,nameW:n*19,qtyX:q,qtyW:d*10,digits:d,implicit:false,y,h:20,end:end+10}})}}
 if(candidates.size!==1)return null;const p=[...candidates.values()][0].parts;return{wrapCandidate:true,parts:p,nameHint:null,qtyHint:quantity(a,p.qtyX,p.y,p.digits)?.qty??null};
}
function inspect(a){
 if(a.length!==W*H)return {kind:"other",score:-1};const {x,y,s}=align(a);if(s<PREFIX_MIN)return{kind:"other",score:s};
 const base={score:s,x,y,...mask(a,x,y),vision:true};
 const gold=goldGrammar(a,x,y,s);if(gold)return{...base,kind:gold.known?"known":"complete",...gold};
 // Grammar first: do not compare names of different lengths. Only complete
 // two-bang structures can yield a recorded value or be sent to OCR.
 let best=null;
 for(let n=1;n<=24;n++){const z=symbols(a,x,y,n);if(z){const score=Math.min(z.m,z.b);if(!best||score>best.score)best={...z,score,implicit:false}}
 const b=ending(a,x+57+19*n+4,y);if(b>=SYMBOL_MIN&&(!best||b>best.score))best={n,b,score:b,implicit:true,end:x+57+19*n+33}}
 if(!best){const review=longReview(a,x,y,s);return review?{...base,kind:"complete",...review}:{...base,kind:"partial",...(wrappedGeometry(a,x,y)||{})}};
 const name=nameMatch(a,x+57,y,best.n),parts={nameX:x+57,nameW:best.n*19,qtyX:best.q||0,qtyW:best.implicit?0:best.d*10,digits:best.implicit?0:best.d,implicit:best.implicit,y,h:20,end:best.end};
 if(name){const v=best.implicit?{qty:1,s:1}:quantity(a,best.q,y,best.d);if(v)return{...base,kind:"known",parts,known:{name:name.k,qty:v.qty,method:"game-template",confidence:Math.round(100*Math.min(s,name.s,best.score,v.s))}}}
 return{...base,kind:"complete",parts,nameHint:name?.k||null,qtyHint:best.implicit?1:quantity(a,best.q,y,best.d)?.qty??null};
}
// The game wraps the second full-width exclamation mark to the next line.
// Only promote a pre-existing high-confidence review candidate with visual evidence.
function confirmWrapped(o,nextLine){
 if(!(o?.reviewOnly&&o.candidateKnown)&&!o?.wrapCandidate)return o;
 if(!nextLine||nextLine.length!==W*H)return o;
 let best=-1,bx=0,by=0;
 for(let dx=4;dx<=6;dx++)for(let dy=-2;dy<=2;dy++){const x=o.x+dx,y=o.y+dy,s=ncc(nextLine,model.bang,x,y);if(s>best){best=s;bx=x;by=y}}
 if(best<.92)return o;
 let peak=0,extra=0;for(let j=by;j<by+20;j++){for(let i=bx;i<bx+10;i++)peak=Math.max(peak,nextLine[j*W+i]);for(let i=bx+15;i<Math.min(W,bx+320);i++)if(nextLine[j*W+i]>125)extra++}
 if(peak<150||extra>4)return o;
 if(o.wrapCandidate)return{...o,kind:"complete",wrapCandidate:false,wrapped:true};
 return{...o,kind:"known",reviewOnly:false,known:{...o.candidateKnown,confidence:Math.min(o.candidateKnown.confidence,Math.round(best*100)),wrapped:true},candidateKnown:null};
}
root.DaphneRewardVision={confirmWrapped,W,H,inspect,align,ncc,model,nameMatch,localChar,goldGrammar};
})(globalThis);
