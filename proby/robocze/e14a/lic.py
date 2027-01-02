import sys,json;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/characters')
import glb
for f in ['packages/app/public/models/mori.vrm','packages/app/public/models/base-female.vrm','packages/app/public/models/seki.vrm','tools/blender/characters/chars/seki/baza.vrm']:
    m=glb.Glb(f).json['extensions']['VRM']['meta'];print(f,json.dumps({k:v for k,v in m.items() if k not in('texture',)},ensure_ascii=False))
