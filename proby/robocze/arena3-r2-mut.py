import subprocess,sys
R="/home/user/SpinalTap/.claude/worktrees/arena3/packages/app/"
M=[("src/arena/arena-run.ts","lerp(e.prevPosition, e.position, this.alpha)","e.position"),
("src/arena/arena-run.ts","lerpAngle(e.prevYaw, e.yaw, this.alpha)","e.yaw"),
("src/arena/arena-run.ts","    this.alpha = alpha;\n",""),
("src/arena/arena-run.ts",'this.situation.car ? this.sim.world.with("car").first : this.sim.player()',"this.sim.player()"),
("src/arena/arena-run.ts","    feedOwnCarLamps(this.render.vehicles.own, this.sim, 0);\n",""),
("src/arena/arena-play.ts","    if (end) this.past = SIM_DT;\n",""),
("src/arena/arena-play.ts","    const mine = ++this.opening;\n    this.past = SIM_DT;\n","    const mine = ++this.opening;\n")]
for f,a,b in M:
    s=open(R+f).read(); assert s.count(a)==1,a
    open(R+f,"w").write(s.replace(a,b))
    try: o=subprocess.run("cd %s/../.. && pnpm exec vitest run packages/app/test/arena-play.test.ts packages/app/test/arena-situations.test.ts | grep -E '×|Tests '"%R,shell=True,capture_output=True,text=True).stdout
    finally: open(R+f,"w").write(s)
    print("##",a.strip()[:70],"\n",o,flush=True)
