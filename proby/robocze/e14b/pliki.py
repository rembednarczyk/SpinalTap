"""Pliki tylko do arkusza: ciało z głową i jedną częścią stroju; oraz pełny strój złożony z części."""
import sys,json;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters');import glb
src,out=sys.argv[1:3];ALL=['Bluzka','Spodnie','Buty','Kurtka']
for name,parts in [(n.lower(),[n]) for n in ALL]:
    g=glb.Glb(src);J=g.json;B=bytearray(g.bin);names=[m['name'] for m in J['materials']]
    for m in J['meshes']:
        if m['name']=='Body.baked':
            q=[x for x in m['primitives'] if 'Body_00_SKIN' in names[x['material']]]
            p=g.array(q[0]['attributes']['POSITION']);t=g.array(q[0]['indices']).reshape(-1,3);c=p[t].mean(1)
            t=t[(c[:,1]>1.34)&(abs(c[:,0])<.2)].astype('<u4').ravel()
            B.extend(b'\0'*(-len(B)%4));J['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':t.nbytes});B.extend(t.tobytes())
            J['accessors'].append({'bufferView':len(J['bufferViews'])-1,'componentType':5125,'count':len(t),'type':'SCALAR'});q[0]['indices']=len(J['accessors'])-1;m['primitives']=q
    b=next(k for k,n in enumerate(J['nodes']) if 'mesh' in n and J['meshes'][n['mesh']]['name']=='Body.baked')
    for s in ['Cialo']+parts:
        i=next(k for k,m in enumerate(J['meshes']) if m['name']==s+'.baked');J['nodes'].append({**J['nodes'][b],'name':s,'mesh':i});k=len(J['nodes'])-1
        up=[x for x in J['nodes'] if b in x.get('children',[])];(up[0]['children'] if up else J['scenes'][0]['nodes']).append(k)
    J['buffers'][0]['byteLength']=len(B);open(f'{out}/cz-{name}.vrm','wb').write(glb.pack(J,bytes(B)))
