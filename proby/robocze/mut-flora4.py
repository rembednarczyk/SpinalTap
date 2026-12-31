import subprocess,re
F='/home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mapcity/plants-grown.ts'
o=open(F).read()
def run():
    r=subprocess.run('VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 60 node_modules/.bin/vitest run packages/engine/test/plants-grown.test.ts',shell=True,capture_output=True,text=True,cwd='/home/user/SpinalTap/.claude/worktrees/drzewa')
    return re.findall(r'Tests .*',r.stdout)
M=[('bez zmian','',''),('bez liści końców','const END_LEAVES = 20;','const END_LEAVES = 0;'),('liście pod rdzeniem','const END_LIFT = 0.03;','const END_LIFT = -0.025;'),('rdzeń krótszy','b.length / 2, b.height - inset]','b.length / 2 - inset / 2, b.height - inset]'),('pędy nieskracane','const STEM_REACH = 0.92;','const STEM_REACH = 9;'),('pędy za krótkie','const STEM_REACH = 0.92;','const STEM_REACH = 0.4;'),('liście jednego końca','for (const s of [-1, 1])\n    for (let k','for (const s of [1])\n    for (let k')]
try:
    for n,a,b in M:
        if a: assert o.count(a)==1,n
        open(F,'w').write(o.replace(a,b) if a else o); print(n,run(),flush=True)
finally: open(F,'w').write(o)
