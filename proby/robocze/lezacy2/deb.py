f='/home/user/SpinalTap/.claude/worktrees/lezacy2/packages/engine/src/npr/toon-shader.ts'
s=open(f).read()
a="* (0.35 + 0.65 * moon);\n#ifdef DUSK\n  // What"
assert s.count(a)==1
s=s.replace(a,"* (0.35 + 0.65 * moon);\n  if (rimStrength > 0.001 && fres > 0.68) { float nv = dot(n, v); color = nv < -0.3 ? vec3(1.0,0.0,0.0) : nv < -0.15 ? vec3(1.0,1.0,0.0) : nv < 0.0 ? vec3(0.0,1.0,0.0) : nv < 0.15 ? vec3(0.0,1.0,1.0) : vec3(0.0,0.0,1.0); }\n#ifdef DUSK\n  // What")
open(f,'w').write(s)
