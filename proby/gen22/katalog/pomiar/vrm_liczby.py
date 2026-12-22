# Trójkąty, prymitywy, wierzchołki, kości i tekstury z nagłówków plików VRM/GLB (tylko odczyt).
import json,struct,sys,glob,os
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); A=j['accessors']
    tri=ver=prim=morph=0; mats=set(); seen=set()
    for m in j['meshes']:
        for p in m['primitives']:
            prim+=1; tri+=A[p['indices']]['count']//3; mats.add(p.get('material'))
            morph=max(morph,len(p.get('targets',[])))
            k=p['attributes']['POSITION']
            if k not in seen: seen.add(k); ver+=A[k]['count']
    joints=set(x for s in j.get('skins',[]) for x in s['joints'])
    names=[j['nodes'][x].get('name','') for x in joints]
    sec=sum('J_Sec' in x or 'HairJoint' in x for x in names)
    print(os.path.basename(f),'MB %.2f'%(len(b)/1e6),'tri',tri,'wierz',ver,'prym',prim,'mat',len(mats),'kości',len(joints),'w tym sec',sec,'skins',len(j.get('skins',[])),'meshes',len(j['meshes']),'morph',morph,'anim',len(j.get('animations',[])))
