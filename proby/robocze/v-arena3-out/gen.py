import json
A="packages/app/src/arena/";T="packages/app/test/"
C=[T+"arena-calls-session.test.ts"];P=[T+"arena-play.test.ts"];S=[T+"arena-situations.test.ts"];O=["packages/sim/test/own-world-cover.test.ts"]
L=[
("walka zza osłony nie zna punktu","packages/sim/src/systems/ai/ganger-cover.ts","ctx && c?.point ? ctx.streamer.cover.of(c.point) : undefined","ctx && c?.point ? (undefined as CoverPoint | undefined) : undefined",O),
("ukrycie nie zna punktu","packages/sim/src/systems/cover-system.ts",'c?.phase === "hide" && c.point ? ctx.streamer.cover.of(c.point)','c?.phase === "hide" && c.point ? ctx.streamer.cover.of("x")',O),
("arena bez id gracza","packages/app/src/arena/arena-run.ts","playerId: () => this.sim.player()?.id ?? null","playerId: () => null",C),
("arena bez czasu gry","packages/app/src/arena/arena-run.ts","playSeconds: () => this.sim.tick / SIM_HZ","playSeconds: () => 0",C),
("tryb kamery przed czyszczeniem","packages/app/src/arena/arena-run.ts","    this.view.reset();\n    render.setCameraMode(this.sim.domain.preferences.cameraMode);","    render.setCameraMode(this.sim.domain.preferences.cameraMode);\n    this.view.reset();",C),
("otwarcie bez czasu na końcu kroku",A+"arena-play.ts","    const mine = ++this.opening;\n    this.past = SIM_DT;","    const mine = ++this.opening;",P),
("koniec bez wyrównania",A+"arena-play.ts","    if (end) this.past = SIM_DT;\n","",P),
("obraz bez liczby kroków",A+"arena-play.ts","passed, step - from)","passed, 0)",P),
("klatka bez czasu",A+"arena-play.ts","this.scene.draw(this.state.view, 1, SIM_DT, 1);","this.scene.draw(this.state.view, 1, 0, 1);",P),
("lista godzin bez skutku",A+"arena-panel.ts","void play.open({ hour: Number(h) })","void h",P),
("lista tempa bez skutku",A+"arena-panel.ts","play.setTempo(Number(t) as Tempo)","void t",P),
("auto z boku pasażera",A+"situations.ts","ahead: 0, turn: -RIGHT, yaw: EAST","ahead: 0, turn: RIGHT, yaw: EAST",S),
]
for n,f,a,b,t in L:
    s=open(f).read(); assert s.count(a)==1,(n,s.count(a))
json.dump({"opis":"weryfikacja areny 3","testy":C+P+S+O,"mutacje":[dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie="pada") for n,f,a,b,t in L]},open("../v-arena3-out/mut.json","w"),ensure_ascii=False,indent=1)
