import sys
F='/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki/bodylines.py'
def zam(*pairs):
    s=open(F).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(F,'w').write(s)
