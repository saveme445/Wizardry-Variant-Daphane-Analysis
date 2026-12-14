#!/usr/bin/env python3
"""Local dictionary-free recognition-only benchmark. No game data is uploaded.
Requires Node, Pillow, numpy, OpenCC and a compatible PaddleOCR/PaddlePaddle installation.
Usage: python tools/recognition-only.py fixture.json --output result.json
Use --geometry-only to check localization without loading a model.
"""
import argparse, base64, io, json, pathlib, subprocess, unicodedata, time
from collections import defaultdict
from PIL import Image, ImageOps
import numpy as np

NODE = r"""
const fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({atob});
vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),ctx);
const G=ctx.DaphneOCRGeometry;
const rows=JSON.parse(fs.readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(rows.map(row=>{
 const b=Buffer.from(row.gray,'base64');
 if(b.length!==620*72)throw Error('wrong dimensions');
 return {id:row.id,frame:row.frame,geometry:G.geometry(b.subarray(0,620*48),b.subarray(620*24,620*72))};
})));
"""

def geometry_only(samples, images, root):
    inputs=[dict(id=s['id'],frame=s['frame'],gray=base64.b64encode(im.tobytes()).decode('ascii')) for s,im in zip(samples,images)]
    p=subprocess.run(['node','-e',NODE,str(root/'ocr-geometry.js')],input=json.dumps(inputs),text=True,capture_output=True,check=True)
    return json.loads(p.stdout)

def prepare(im,p,kind,mode):
    x=p['nameX'] if kind=='name' else p['qtyX']
    w=p['nameW'] if kind=='name' else p['qtyW']
    y,h=p['y'],p['h']
    crop=im.crop((x,y,x+w,y+h))
    if mode=='invert': crop=ImageOps.invert(crop)
    if mode=='contrast':
        a=np.asarray(crop,dtype=float)
        crop=Image.fromarray(np.clip((a-55)*255/150,0,255).astype('uint8'))
    crop=crop.resize((max(1,crop.width*4),max(1,crop.height*4)),Image.Resampling.BICUBIC)
    crop=ImageOps.expand(crop,border=12,fill=255 if mode=='invert' else 37)
    return np.asarray(crop.convert('RGB'))[:,:,::-1].copy()

def normalized(raw,convert):
    return ''.join(unicodedata.normalize('NFKC',convert(str(raw))).split())

def candidate(raw,g,convert,qty=None):
    if not g:return None
    q=g.get('qty') if g.get('qty') is not None else qty
    if not isinstance(q,int) or not 1<=q<=999999:return None
    if g['kind']=='currency':return dict(name='金幣',qty=q)
    name=normalized(raw,convert)
    if len(name)!=g['parts']['nameW']//19:return None
    if any(not ('\u3400'<=c<='\u9fff' or '\U00020000'<=c<='\U000323af') for c in name):return None
    return dict(name=name,qty=q)

def read_recognizer(model,image):
    output=list(model.predict(input=image,batch_size=1))
    if len(output)!=1:raise ValueError('unexpected recognition count')
    r=output[0].json
    if isinstance(r,str):r=json.loads(r)
    r=r.get('res',r)
    return str(r['rec_text']),float(r['rec_score'])

def evaluate(rows):
    grouped=defaultdict(list)
    for r in rows:grouped[r['id']].append(r)
    exact=wrong=unresolved=0
    for a in grouped.values():
        if len(a)==2 and a[0]['candidate'] is not None and a[0]['candidate']==a[1]['candidate']:
            if all(r['candidate']==r['expected'] for r in a):exact+=1
            else:wrong+=1
        else:unresolved+=1
    return dict(frames=len(rows),exactFrames=sum(r['candidate']==r['expected'] for r in rows),events=len(grouped),exactEvents=exact,wrongEvents=wrong,unresolved=unresolved,rows=rows)

def run_model(model,samples,images,geometries,convert,mode):
    rows=[]
    for s,im,z in zip(samples,images,geometries):
        started=time.perf_counter();g=z['geometry'];raw='';qraw='';score=None;qty=None;v=None;err=None
        try:
            if g:
                p=g.get('parts')
                if g['kind']=='item':raw,score=read_recognizer(model,prepare(im,p,'name',mode))
                if g.get('qty') is None and p and p.get('qtyW',0)>0:
                    qraw,_=read_recognizer(model,prepare(im,p,'qty',mode))
                    q=normalized(qraw,convert)
                    if p.get('comma'):
                        import re
                        if re.fullmatch(r'[1-9][0-9]{0,2},[0-9]{3}',q):q=q.replace(',','')
                        else:q=''
                    if q.isascii() and q.isdigit() and q[0]!='0' and len(q)==p['digits']:qty=int(q)
                v=candidate(raw,g,convert,qty)
        except Exception as e:err=str(e)
        rows.append(dict(id=s['id'],frame=s['frame'],time=s['time'],raw=raw,qtyRaw=qraw,score=score,geometry=g,candidate=v,expected=s['expected'],error=err,ms=(time.perf_counter()-started)*1000))
    return evaluate(rows)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('fixture',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path,required=True)
    p.add_argument('--models',nargs='+',default=['PP-OCRv6_medium_rec','chinese_cht_PP-OCRv3_mobile_rec'])
    p.add_argument('--preps',nargs='+',choices=['raw','invert','contrast'],default=['raw','invert','contrast'])
    p.add_argument('--device',default='cpu');p.add_argument('--geometry-only',action='store_true')
    p.add_argument('--model-source',choices=['BOS','HUGGINGFACE'],default=None)
    args=p.parse_args()
    pack=json.loads(args.fixture.read_text(encoding='utf-8'));samples=pack['samples']
    if pack.get('schema')!='daphne-ocr-benchmark-v1' or not 0<len(samples)<=200:raise ValueError('unsupported fixture')
    images=[Image.open(io.BytesIO(base64.b64decode(s['png'].split(',',1)[1]))).convert('L') for s in samples]
    if any(im.size!=(620,72) for im in images):raise ValueError('unexpected dimensions')
    root=pathlib.Path(__file__).resolve().parent.parent
    gs=geometry_only(samples,images,root)
    report=dict(schema='daphne-recognition-only-v1',sources=pack.get('sources',[]),geometry=dict(frames=len(gs),localized=sum(z['geometry'] is not None for z in gs),quantityExact=sum(bool(z['geometry']) and z['geometry'].get('qty')==s['expected']['qty'] for z,s in zip(gs,samples)),rows=gs),runs=[])
    def save():args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    save()
    if args.geometry_only:return
    if args.model_source:
        import os
        os.environ['PADDLE_PDX_MODEL_SOURCE']=args.model_source
    try:
        from paddleocr import TextRecognition
        from opencc import OpenCC
        convert=OpenCC('s2t').convert
    except Exception as e:
        report['initError']=str(e);save();raise
    for name in args.models:
        try:model=TextRecognition(model_name=name,device=args.device)
        except Exception as e:
            report['runs'].append(dict(model=name,initError=str(e)));save();continue
        for mode in args.preps:
            report['runs'].append(dict(model=name,prep=mode,evaluation=run_model(model,samples,images,gs,convert,mode)))
            save()
        del model
if __name__=='__main__':main()
