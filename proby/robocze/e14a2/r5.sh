S=/tmp/claude-0/s/999399459739/scratchpad/e14a2; W=/home/user/SpinalTap/.claude/worktrees/rysunek; E=/root/wzor-seki/e14a2
while [ ! -s $S/po5.vrm ]; do sleep 3; done; sleep 2; cat $S/build5.log
cp $S/po5.vrm $S/po.vrm; cp $S/po5.vrm $W/packages/app/public/models/seki.vrm
cd $W; cp packages/app/public/models/ktx2/raport.json $S/rap-przed5.json
/home/user/bin/seki-heavy timeout 400 pnpm -s wypiek:ktx2 packages/app/public/models/seki.vrm | tail -2
python3 -I - <<'P'
import json
p='packages/app/public/models/ktx2/raport.json';n=json.load(open(p));b=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/e14a2/rap-przed5.json'))
print(type(b).__name__, list(b)[:5] if isinstance(b,dict) else len(b)); json.dump(n,open('/tmp/claude-0/s/999399459739/scratchpad/e14a2/rap-nowy5.json','w'),indent=1,ensure_ascii=False)
def scal(b,n):
    if isinstance(b,list):
        k=next(k for k in ('plik','file','name','nazwa') if k in b[0]); d={x[k]:x for x in n}; return [d.get(x[k],x) for x in b]
    o=dict(b)
    for k,v in n.items():
        if k in b and isinstance(v,list) and v and isinstance(v[0],dict): o[k]=scal(b[k],v)
        elif k in b and isinstance(v,dict): o[k]={**b[k],**v}
        elif k not in b: o[k]=v
    return o
t=scal(b,n); raw=json.dumps(t,indent=1,ensure_ascii=False); old=open('/tmp/claude-0/s/999399459739/scratchpad/e14a2/rap-przed5.json').read(); open(p,'w').write(raw+('\n' if old.endswith('\n') else ''))
P
git diff --stat
cp $S/podglad-tmp.ts tools/character-preview/src/podglad-tmp.ts
cd $S; python3 plik.py po.vrm $E/pod-po.vrm && bash orto.sh pod-po; ls -la $E/orto-pod-po
echo KONIEC5
