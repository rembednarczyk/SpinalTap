import sys
p="/home/user/SpinalTap/.claude/worktrees/cien-resztki/packages/engine/src/npr/toon-shader-light.ts"
s=open(p).read(); a="hairEdgeAt(n, v), sheetHair));\n"; assert s.count(a)==1
s=s.replace(a,a+"  if (sheetHair > 0.5) color = "+sys.argv[1]+";\n")
b="LIGHT_RIM_GLSL = /* glsl */ `"; assert s.count(b)==1
s=s.replace(b,b+"  vec3 base = color;\n")
open(p,"w").write(s)
