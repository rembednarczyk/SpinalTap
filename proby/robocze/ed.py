import glob,sys
R="/home/user/SpinalTap/.claude/worktrees/adr/docs/adr/"
def run(edits):
    bad=0
    for num,pairs in edits.items():
        p=glob.glob(R+(num if num.endswith(".md") else num+"-*.md"))[0]
        t=open(p,encoding="utf-8").read(); n0=len(t.encode())
        for old,new in pairs:
            c=t.count(old)
            if c!=1: print("!!",num,c,old[:90]); bad+=1; continue
            t=t.replace(old,new)
        open(p,"w",encoding="utf-8").write(t)
        print(num,n0,"->",len(t.encode()),f"{(len(t.encode())/n0-1)*100:+.1f}%")
    sys.exit(bad>0)
