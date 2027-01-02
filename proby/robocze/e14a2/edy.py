import re,sys
F='/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki/bodylines.py'
def zam(*pairs):
    s=open(F).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(F,'w').write(s)
def linia(start,new):
    s=open(F).read().split('\n');k=[i for i,l in enumerate(s) if l.startswith(start)];assert len(k)==1,(len(k),start);s[k[0]]=new;open(F,'w').write('\n'.join(s))
