#!/usr/bin/env python3
"""Offline per-event OCR audit. Expected labels used ONLY for metrics, never flags."""
import argparse, base64, collections, hashlib, io, json, math
from pathlib import Path
import numpy as np
from PIL import Image

def audit(results, fixture, threshold=.5):
    samples=fixture['samples']; refs={(s['id'],s['frame']):s for s in samples}
    if len(refs)!=len(samples): raise ValueError('duplicate fixture key')
    ids=collections.defaultdict(list)
    for k in refs: ids[k[0]].append(k)
    modes={}
    for mode in ('raw','invert'):
        rows=results[mode]['rows']; m={(r['id'],r['frame']):r for r in rows}
        if len(m)!=len(rows) or set(m)!=set(refs): raise ValueError('missing/duplicate/extra row: '+mode)
        modes[mode]=m
    records=[]
    for id,keys in sorted(ids.items()):
        if len(keys)!=2 or {k[1] for k in keys}!={0,1}: raise ValueError('expected two frames: '+id)
        keys.sort(); flags=set(); views=[]; values=set(); low=[]
        for mode,m in modes.items():
            for k in keys:
                r=m[k]; v=r.get('candidate'); scores=r.get('scores') or []; raw=r.get('raw','')
                if not v or not isinstance(v.get('name'),str) or not isinstance(v.get('qty'),int) or v['qty']<=0:
                    flags.add('missing-or-invalid-candidate')
                else: values.add((v['name'],v['qty']))
                if len(scores)!=len(raw) or not scores or any(not isinstance(x,(int,float)) or not math.isfinite(x) or not 0<=x<=1 for x in scores):
                    flags.add('missing-or-invalid-character-scores'); minscore=None
                else:
                    minscore=min(scores)
                    for i,x in enumerate(scores):
                        if x<threshold: low.append(dict(mode=mode,frame=k[1],index=i,char=raw[i],score=x))
                views.append(dict(mode=mode,frame=k[1],raw=raw,candidate=v,minScore=minscore))
        if low: flags.add('low-character-score')
        if len({v[0] for v in values})>1: flags.add('name-disagreement')
        if len({v[1] for v in values})>1: flags.add('quantity-disagreement')
        a,b=[np.array(Image.open(io.BytesIO(base64.b64decode(refs[k]['png'].split(',',1)[1]))).convert('L'),dtype=float) for k in keys]
        if a.shape!=b.shape: raise ValueError('shape mismatch: '+id)
        av=a.ravel(); bv=b.ravel(); av0=av-av.mean(); bv0=bv-bv.mean(); denom=np.linalg.norm(av0)*np.linalg.norm(bv0)
        ncc=float(np.clip(av0@bv0/denom,-1,1)) if denom else None
        expected=refs[keys[0]]['expected']
        if refs[keys[1]]['expected']!=expected: raise ValueError('inconsistent truth: '+id)
        # Offline truth, after flags have already been determined.
        raw_correct=all(modes['raw'][k].get('candidate')==expected for k in keys)
        invert_correct=all(modes['invert'][k].get('candidate')==expected for k in keys)
        records.append(dict(id=id,expected=expected,times=[refs[k]['time'] for k in keys],flags=sorted(flags),lowCharacters=low,views=views,nearDuplicate=ncc is not None and ncc>=.999,pixelNCC=ncc,identicalPixelFraction=float(np.mean(a==b)),meanAbsPixelDifference=float(np.mean(abs(a-b))),rawCorrect=raw_correct,invertCorrect=invert_correct))
    bad=[r for r in records if not r['rawCorrect'] or not r['invertCorrect']]; flagged=[r for r in records if r['flags']]
    summary=dict(events=len(records),rawExact=sum(r['rawCorrect'] for r in records),invertExact=sum(r['invertCorrect'] for r in records),flagged=len(flagged),errors=len(bad),flaggedErrors=sum(bool(r['flags']) for r in bad),unflaggedErrors=sum(not r['flags'] for r in bad),flaggedCorrect=sum(r['rawCorrect'] and r['invertCorrect'] for r in flagged),nearDuplicatePairs=sum(r['nearDuplicate'] for r in records),identicalPairs=sum(r['identicalPixelFraction']==1 for r in records))
    return dict(schema='daphne-ocr-failure-audit-v1',threshold=threshold,summary=summary,records=records)

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('results',type=Path);p.add_argument('fixture',type=Path);p.add_argument('--output',type=Path,required=True);p.add_argument('--threshold',type=float,default=.5);a=p.parse_args()
    if not 0<=a.threshold<=1: p.error('threshold must be in [0,1]')
    d=audit(json.loads(a.results.read_text()),json.loads(a.fixture.read_text()),a.threshold)
    d['sourceSHA256']={k:hashlib.sha256(f.read_bytes()).hexdigest() for k,f in [('results',a.results),('fixture',a.fixture)]}
    a.output.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8'); print(json.dumps(d['summary'],ensure_ascii=False))
if __name__=='__main__':main()
