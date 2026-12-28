import json,numpy as np,pickle
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2/d1.json'))
TALK={2,3,4,13,16,18}
out={}
for e in d:
    p={k:np.array(v) for k,v in e['parts'].items()}
    out.setdefault(('talk' if e['id'] in TALK else 'pace',e['cast']),[]).append(dict(t=e['t'],p=p,head=np.array(e['head']),mid=np.array(e['mid']),up=np.array(e['up']),f=e['fingers']))
pickle.dump(out,open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2/d1.pkl','wb'))
for k,fr in out.items():
    heads=np.array([f['head'] for f in fr]);
    near=[];
    for f in fr:
        h=f['p'].get('head',np.zeros((1,3))+999); a=f['mid']*1.0
        near.append(np.linalg.norm(h-a,axis=1).min())
    print(k,len(fr),'mid',fr[0]['mid'],'head mean',heads.mean(0).round(),'sd',heads.std(0).round(),'near head-knuckle min/med',round(min(near)),round(np.median(near)),'up',np.mean([f['up'] for f in fr],0).round(2),{q:len(v) for q,v in fr[0]['p'].items()}, 'f',np.mean([f['f'] for f in fr],0).round(2))
