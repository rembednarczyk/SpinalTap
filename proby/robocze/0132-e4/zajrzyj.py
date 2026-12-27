import sys,json
sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/characters']
from glb import Glb
for f in sys.argv[1:]:
    g=Glb(f) if not hasattr(Glb,'read') else Glb.read(f)
    j=g.json
    print(f,{k:len(v) for k,v in j.items() if isinstance(v,list)},len(g.bin))
    for m in j['meshes']:
        for q in m['primitives']:
            print(m['name'],j['materials'][q['material']]['name'],{k:(j['accessors'][v]['count'],j['accessors'][v]['componentType']) for k,v in q['attributes'].items()},j['accessors'][q['indices']]['count']//3,len(q.get('targets',[])))
    print([ (i.get('mimeType'),j['bufferViews'][i['bufferView']]['byteLength'],i.get('name')) for i in j['images']])
    print(list(j['extensions']['VRM']), len(j['nodes']), list(j.get('extras',{})))
