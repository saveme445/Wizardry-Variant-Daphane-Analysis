#!/usr/bin/env python3
"""Open vocabulary glyph + lexical reranking experiment (not a live OCR engine).
Inputs: the private 80-frame fixture, geometry JSON, previous v6 reanalysis,
and a generic Traditional Chinese lexicon extracted from Tesseract chi_tra DAWG.
No item names or expected answers are used for decoding. Expected answers are
used only in evaluation. Font files are local system dependencies, not bundled.
"""
import argparse, base64, collections, io, json, math
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def norm(a):
    a=a.reshape(len(a),-1).astype("float32")
    a-=a.mean(1,keepdims=True)
    a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-6
    return a

def render(font,c):
    im=Image.new("L",(81,81))
    ImageDraw.Draw(im).text((40.5,40.5),c,font=font,fill=255,anchor="mm")
    return cv2.resize(np.array(im),(27,27),interpolation=cv2.INTER_AREA)

def rank(records,chars,fontdir,regions):
    obs=norm(np.stack([r[0] for r in records]))
    sim=np.full((len(records),len(chars)),-1,dtype="float32")
    for weight,region in regions:
        font=ImageFont.truetype(str(fontdir/("NotoSerifCJK-"+weight+".ttc")),54,index=region)
        atlas=np.stack([cv2.GaussianBlur(render(font,c),(3,3),.8) for c in chars])
        for dy in range(-2,3):
            for dx in range(-2,3):
                scores=obs@norm(atlas[:,4+dy:24+dy,5+dx:24+dx]).T-.008*(abs(dx)+abs(dy))
                np.maximum(sim,scores,out=sim)
    idx={c:i for i,c in enumerate(chars)}
    by=collections.defaultdict(list)
    for j,(_,raw,k,i) in enumerate(records):
        z=sim[j]
        cand=set(np.argsort(-z)[:32])|({idx[raw]} if raw else set())
        by[k].append((i,raw,[(chars[t],float(z[t])) for t in sorted(cand,key=lambda t:(-z[t],t))]))
    return by

def decode(positions,freq,pairs,prior=True):
    beam=[("",0.)]
    for _,raw,cs in sorted(positions):
        candidates=[]
        for pref,score in beam:
            for c,s in cs:
                p=.018*math.log1p(freq[c])+.035*math.log1p(pairs[pref[-1:]+c]) if prior else 0
                candidates.append((pref+c,score+s+p+(.055 if c==raw else 0)))
        beam=sorted(candidates,key=lambda x:(-x[1],x[0]))[:64]
    return beam[:5]

def summarize(rows,mode,low_only):
    grouped=collections.defaultdict(list);changed=lost=recovered=0
    for r in rows:
        raw=r["raw"];b=r.get(mode)
        v={**raw,"name":b[0][0]} if raw and b and (not low_only or r["score"]<.94) else raw
        correct=v==r["expected"];was=raw==r["expected"]
        changed+=v!=raw;lost+=was and not correct;recovered+=not was and correct
        grouped[r["id"]].append((v,r["expected"]))
    exact=sum(len(a)==2 and all(v==e for v,e in a) for a in grouped.values())
    wrong=sum(len(a)==2 and a[0][0] is not None and a[0][0]==a[1][0] and a[0][0]!=a[0][1] for a in grouped.values())
    return dict(exactFrames=sum(r["raw"]==r["expected"] for r in rows)+recovered-lost,
                exactEvents=exact,wrongEvents=wrong,unresolved=len(grouped)-exact-wrong,
                changedFrames=changed,lostCorrectFrames=lost,recoveredFrames=recovered)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("fixture",type=Path);ap.add_argument("geometry",type=Path);ap.add_argument("reanalysis",type=Path);ap.add_argument("lexicon",type=Path)
    ap.add_argument("--output",type=Path,required=True)
    ap.add_argument("--fontdir",type=Path,default=Path("/usr/share/fonts/opentype/noto"))
    ap.add_argument("--ming",type=Path,default=Path("/usr/share/fonts/truetype/arphic/uming.ttc"))
    ap.add_argument("--synthetic",choices=["none","clean","stress"],default="none")
    ap.add_argument("--tc-only",action="store_true")
    a=ap.parse_args()
    words=set(w.strip() for w in a.lexicon.read_text(encoding="utf-8").splitlines() if 2<=len(w.strip())<=8 and all("\u3400"<=c<="\u9fff" for c in w.strip()))
    freq=collections.Counter(c for w in words for c in set(w))
    pairs=collections.Counter(w[i:i+2] for w in words for i in range(len(w)-1))
    pack=json.loads(a.fixture.read_text(encoding="utf-8"))["samples"]
    geo={(r["id"],r["frame"]):r for r in json.loads(a.geometry.read_text(encoding="utf-8"))}
    res={(r["id"],r["frame"]):r for r in json.loads(a.reanalysis.read_text(encoding="utf-8"))}
    chars=sorted(set(freq)|set("".join(r["value"]["name"] for r in res.values() if r["value"])))
    regions=[("Bold",3),("Regular",3)] if a.tc_only else [(w,r) for r in [3,0,4] for w in ["Bold","Regular"]]
    records=[];rows=[]
    if a.synthetic!="none":
        rng=np.random.default_rng(631)
        common=sorted(w for w in words if len(w)==2 and all(freq[c]>=3 for c in w))
        names=[];known={r["value"]["name"] for r in res.values() if r["value"]}
        for j in range(60):
            while True:
                name="".join(rng.choice(common,2))
                if name not in known and name not in names:break
            names.append(name)
        for j,name in enumerate(names):
            path=a.ming if j%2==0 else a.fontdir/"NotoSansCJK-Regular.ttc";region=1 if j%2==0 else 3
            f=ImageFont.truetype(str(path),54 if a.synthetic=="clean" else int(rng.integers(48,61)),index=region)
            for i,c in enumerate(name):
                b=render(f,c)
                if a.synthetic=="clean":
                    b=cv2.GaussianBlur(b,(3,3),.8)[4:24,5:24].astype(float)
                    b=np.clip(b*.65+35+rng.normal(0,3,b.shape),0,255).astype("uint8")
                else:
                    b=cv2.GaussianBlur(b,(5,5),float(rng.uniform(.5,1.3)))
                    dy,dx=rng.integers(-2,3,2);b=b[4+dy:24+dy,5+dx:24+dx].astype(float)
                    bg=cv2.resize(rng.uniform(15,90,(4,4)),(19,20))
                    b=np.clip(b*rng.uniform(.4,.8)+bg+rng.normal(0,7,b.shape),0,255).astype("uint8")
                records.append((b,"",j,i))
        by=rank(records,chars,a.fontdir,regions)
        rows=[dict(expected=n,visual=decode(by[j],freq,pairs,False),joint=decode(by[j],freq,pairs,True)) for j,n in enumerate(names)]
        summary={m:dict(exactNames=sum(x[m][0][0]==x["expected"] for x in rows),exactCharacters=sum(sum(c==d for c,d in zip(x[m][0][0],x["expected"])) for x in rows),names=len(rows)) for m in ["visual","joint"]}
    else:
        for r in pack:
            k=(r["id"],r["frame"]);g=geo[k]["geometry"];o=res[k];v=o["value"]
            if not v or v["name"]=="金幣" or not isinstance(g,dict) or "nameX" not in g or len(v["name"])!=g["n"]:continue
            im=np.array(Image.open(io.BytesIO(base64.b64decode(r["png"].split(",")[1]))).convert("L"))
            x,y=g["nameX"],g["y"]
            for i,c in enumerate(v["name"]):records.append((im[y:y+20,x+19*i:x+19*(i+1)],c,k,i))
        by=rank(records,chars,a.fontdir,regions)
        for k,o in res.items():
            row=dict(id=k[0],frame=k[1],raw=o["value"],expected=o["expected"],score=o["score"])
            if k in by:
                pos=by[k]
                row["candidates"]=[dict(index=i,raw=c,ranked=cs) for i,c,cs in pos]
                row["beamVisual"]=decode(pos,freq,pairs,False);row["beamJoint"]=decode(pos,freq,pairs,True)
            rows.append(row)
        summary={m+("Low" if low else "All"):summarize(rows,m,low) for m in ["beamVisual","beamJoint"] for low in [False,True]}
    report=dict(schema="daphne-glyph-context-experiment-v1",lexiconWords=len(words),candidateCharacters=len(chars),synthetic=a.synthetic,regions=regions,summary=summary,rows=rows)
    a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(summary,ensure_ascii=False))

if __name__=="__main__":main()
