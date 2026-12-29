import subprocess,sys,re
W=sys.argv[1]; B=W+"/packages/sim/src/world/police-beside.ts"; G=W+"/packages/sim/src/systems/police-stages.ts"; T=W+"/packages/sim/src/world/police-turn.ts"
M=[("baza",G,"",""),
("near []",B,"near: near.filter((o) => !them.includes(o)) };","near: [] };"),
("near bez filtra",B,"near: near.filter((o) => !them.includes(o)) };","near };"),
("goBy parked []",G,"over, near, parked) : { over","over, near, []) : { over"),
("turnShort parkedAhead []",G,"() => parkedAhead(ctx, car));","() => []);"),
("aside->u.aside+over",G,"parked, aside, BRAKE_LAG)","parked, u.aside + over, BRAKE_LAG)"),
("gapRound near zamiast by.near",G,"u.along, by.near, BRAKE_LAG","u.along, near, BRAKE_LAG"),
("rown foldNear",T,"foldNear(path, along, ahead + ROUND.within) === null","foldNear(path, along, ahead) === null"),
("rown besideSpeed",G,"aside, [...near, ...parked])","aside, [...by.near, ...parked])"),
]
for n,f,a,b in M:
    src=open(f).read()
    if a: assert src.count(a)==1,(n,src.count(a)); open(f,"w").write(src.replace(a,b))
    try:
        r=subprocess.run("pnpm exec vitest run packages/sim/test/police-wait-by.test.ts packages/sim/test/police-turn-short.test.ts",shell=True,cwd=W,capture_output=True,text=True)
    finally: open(f,"w").write(src)
    o=re.sub(r"\x1b\[[0-9;]*m","",r.stdout+r.stderr)
    print("##",n,"kod",r.returncode); 
    for l in o.splitlines():
        if re.search(r"^ FAIL|AssertionError|Tests  ",l): print("  ",l[:330])
    sys.stdout.flush()
