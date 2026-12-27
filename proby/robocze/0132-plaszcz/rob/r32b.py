import json,sys,struct; sys.path.insert(0,'.')
import wz,numpy as np
# how square each thigh stands to the hips, per clip: max
for f in sys.argv[1:]:
    raw=open(f+'.vrm','rb').read(); n=struct.unpack('<I',raw[12:16])[0]; S=json.loads(raw[20:20+n])['extras']['sheets'][0]
    P=next(iter(json.load(open(f+'.poz.json')).values()))
    for c in P:
        r=[]
        for q in P[c]:
            h=np.array(q['J_Bip_C_Hips']).reshape(4,4)[:3,:3]; v=[]
            for s in 'LR':
                t=np.array(q[f'J_Bip_{s}_UpperLeg']).reshape(4,4)[:3,:3]; v.append(1-abs(float(t[1]@h[1])) if 0 else float(t[1]@h[1]))
            r.append(v)
        r=np.array(r); print(f,c,'cos min',r.min(0).round(2))
