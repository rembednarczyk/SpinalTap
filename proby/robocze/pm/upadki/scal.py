# scal.py : z przeliczonej tablicy bierze tylko kolumny 5-7 (nowe upadki), reszta jak przed
import re
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'; P='packages/engine/src/renderer/clips/lying-lift.generated.ts'
pat=r'(\w+|"[^"]+"): \[([^\]]*)\]'
old={m[1]:m[2].split(', ') for m in re.finditer(pat,open(K+'lift-przed.ts').read())}
def f(m):
    n=m[2].split(', '); o=old[m[1]]
    return f"{m[1]}: [{', '.join(o[:5]+n[5:8]+o[8:])}]"
s=open(P).read(); open(P,'w').write(re.sub(pat,f,s))
