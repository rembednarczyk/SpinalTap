"""python3 -I wyjmij.py <plaszcz.vrm> <wynik.json>"""
import json,struct,sys
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
nodes=j['nodes']; par={c:i for i,x in enumerate(nodes) for c in x.get('children',[])}
def place(i):
    p=[0,0,0]
    while i is not None:
        x=nodes[i]; assert x.get('rotation',[0,0,0,1])==[0,0,0,1] and 'matrix' not in x,(x['name'])
        p=[a+c for a,c in zip(p,x.get('translation',[0,0,0]))]; i=par.get(i)
    return [round(v,6) for v in p]
want=['J_Bip_C_Hips']+[f'J_Bip_{s}_{l}' for s in 'LR' for l in ('UpperLeg','LowerLeg')]
bones={x['name']:place(i) for i,x in enumerate(nodes) if x['name'] in want}
print({x['name']:(x.get('rotation'),x.get('matrix'),par.get(i)) for i,x in enumerate(nodes) if 'J_Sheet' in x['name']}.__repr__()[:600])
json.dump({'bones':bones,'sheets':j['extras']['sheets']},open(sys.argv[2],'w'),separators=(',',':')); print(bones)
