import sys
p="/home/user/SpinalTap/.claude/worktrees/cien-resztki/packages/engine/src/npr/painted-ink.ts"
s=open(p).read(); a="  return vec4(max(outline, crease), outline, behind, person);"; assert s.count(a)==1
open(p,"w").write(s.replace(a,"  "+sys.argv[1]+"\n"+a))
