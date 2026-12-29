import json
S="/tmp/claude-0/s/999399459739/scratchpad/v-stopy-w/"
def load(t):
    try: return {(r["cast"],r["name"]):r for r in map(json.loads,open(S+f"trans-{t}-0_1.jsonl"))}
    except FileNotFoundError: return {}
h,b=load("v-stopy"),load("v-stopy-baza")
def flat(r,p=""):
    if "low" in r: yield p or "-",r
    for k,v in r.items():
        if isinstance(v,dict): yield from flat(v,k)
print(len(h),len(b))
for k,r in h.items():
    B=dict(flat(b.get(k,{})))
    for p,v in flat(r):
        o=B.get(p,{})
        bad = v["low"]<-0.05 or v["hip"]>0.06 or v["joint"]>0.3 or v["nan"]
        worse = o and (v["low"]<o["low"]-0.01 or v["hip"]>o["hip"]+0.01 or v["joint"]>o["joint"]+0.03)
        if worse or (bad and not o): print(k[0],"|",k[1],p,"| low %.3f@%.2f %s rest %.3f hip %.3f@%.2f joint %.3f@%.2f"%(v["low"],v["lowT"],v["of"],v["rest"],v["hip"],v["hipT"],v["joint"],v["jointT"]),"| baza low %s hip %s joint %s"%(o.get("low"),o.get("hip"),o.get("joint")))
    if "error" in r: print(k,r["error"])
