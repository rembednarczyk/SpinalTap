p='packages/sim/src/systems/ai/ganger-walk.ts'
s=open(p).read()
a="    this.led = null;\n    const dx = x - self"
assert s.count(a)==1
s=s.replace(a,"    (globalThis as any).__rc?.push([goalX, goalZ, this.led?.x, this.led?.z, x, z, self.position.x, self.position.z]);\n"+a)
open(p,'w').write(s)
