import glob,re
R="/home/user/SpinalTap/.claude/worktrees/adr/"
class F:
    def __init__(s,p): s.p=glob.glob(R+p)[0]; s.t=open(s.p,encoding="utf-8").read(); s.n=len(s.t.encode())
    def r(s,a,b):
        assert s.t.count(a)==1,(s.t.count(a),a[:90]); s.t=s.t.replace(a,b)
    def line(s,start,b):
        L=s.t.split("\n"); i=[k for k,x in enumerate(L) if x.startswith(start)]
        assert len(i)==1,(len(i),start[:90])
        if b is None: del L[i[0]]
        else: L[i[0]]=b
        s.t="\n".join(L)
    def cut(s,a,b,new):
        assert s.t.count(a)==1 and s.t.count(b)>=1,(s.t.count(a),s.t.count(b),a[:60])
        i=s.t.index(a); j=s.t.index(b,i+len(a)); s.t=s.t[:i]+new+s.t[j:]
    def w(s):
        open(s.p,"w",encoding="utf-8").write(s.t); m=len(s.t.encode()); print(s.p[len(R):],s.n,"->",m,f"{(m/s.n-1)*100:+.1f}%")
