"""war.py FROM TO key=json ...   : a copy of FROM.vrm with the sheets' numbers changed; loose.x and legs.<bone part>.radius allowed"""
import json,struct,sys,shutil
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
a,b=sys.argv[1:3]; d=open(O+a+'.vrm','rb').read(); n=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+n])
for s in g['extras']['sheets']:
    for kv in sys.argv[3:]:
        k,v=kv.split('=',1); v=json.loads(v)
        if k=='noleg': s['legs']=[l for l in s['legs'] if v not in l['bone']]
        elif k=='siedz':
            for l in s['legs'][-1:]:
                for c in (l,l['bent']): c['radius']=[r-v for r in c['radius']]
        elif k=='ud.wyzej':
            for l in s['legs']:
                if 'UpperLeg' in l['bone']:
                    c=l['bent']; c['radius']=[r-x for r,x in zip(c['radius'],v)]
                    for e,x in zip(('from','to'),v): c[e]=[c[e][0],c[e][1],c[e][2]-x]
        elif k in ('ud.stoi','ud.zgiete','gol.stoi'):
            for l in s['legs']:
                if ('UpperLeg' if k[0]=='u' else 'LowerLeg') in l['bone']:
                    c=l['bent'] if k=='ud.zgiete' else l; c['radius']=[r-x for r,x in zip(c['radius'],v)]
        elif k.startswith('loose.'): s.setdefault('loose',{'turn':1,'drag':4,'down':[.6,.6,.9,.92],'across':.8,'air':0})[k[6:]]=v
        else: s[k]=v
j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); rest=d[20+n:]
open(O+b+'.vrm','wb').write(b'glTF'+struct.pack('<II',2,20+len(j)+len(rest))+struct.pack('<I',len(j))+b'JSON'+j+rest); shutil.copy(O+a+'.json',O+b+'.json')
