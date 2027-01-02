import subprocess,sys,difflib
W="/home/user/SpinalTap/.claude/worktrees/kucanie/"; C=W+"packages/engine/src/renderer/clips/"; K="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/"
def run(cz): return subprocess.run(["bash",K+"sonda.sh"],env={**__import__("os").environ,"CZ":cz},capture_output=True,text=True).stdout.splitlines()[1:]
base={}
for cz,f,a,b in [x.split("@") for x in sys.argv[1:]]:
    if cz not in base: base[cz]=run(cz)
    p=C+f; s=open(p).read(); assert s.count(a)==1,(a,s.count(a))
    try:
        open(p,"w").write(s.replace(a,b)); r=run(cz)
    finally: open(p,"w").write(s)
    d=[(x,y) for x,y in zip(base[cz],r) if x!=y]
    print("##",b,"zmienionych",len(d),"z",len(r))
    for x,y in d[:5]: print("  -",x[:190]); print("  +",y[:190])
