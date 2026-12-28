import json
P=["packages/app/test/pause-still-session.test.ts"]; L=["packages/sim/test/loop-and-render.test.ts"]; R=["packages/engine/test/renderer-stands.test.ts"]; W=["packages/engine/test/world-sounds-stand.test.ts"]; D=["packages/engine/test/drone-in-view.test.ts"]; T=["packages/sim/test/traffic-appear-stop-way.test.ts"]; K=["packages/sim/test/kairos-traffic.test.ts"]; SE=["tools/test-related/test/select.test.ts","tools/test-related/test/graph.test.ts"]
loop="packages/sim/src/loop/fixed-step-loop.ts"; gf="packages/app/src/game-frame.ts"; sl="packages/app/src/session-loop.ts"; br="packages/engine/src/renderer/babylon-renderer.ts"; fx="packages/engine/src/renderer/screen-fx.ts"; au="packages/engine/src/audio/"; ds="packages/engine/src/renderer/drones/drone-slots.ts"
tsel="tools/test-related/src/select.ts"; tg="tools/test-related/src/graph.ts"
m=[]
def a(n,f,t,z,te):
    c=open(f).read().count(t); assert c==1,(n,c)
    m.append(dict(nazwa=n,plik=f,tekst=t,zamiana=z,testy=te))
a("G-1941: obraz w pauzie idzie dalej",loop,"      if (stands) this.stood ??= this.accumulator;\n","",L+P)
a("G-1941: po pauzie dogania czas postoju",loop,"        this.accumulator = this.stood;\n        this.stood = null;\n      } else this.accumulator += elapsed;","        this.accumulator = this.stood + elapsed;\n        this.stood = null;\n      } else this.accumulator += elapsed;",L)
a("G-1941: po pauzie od początku kroku",loop,"        this.accumulator = this.stood;\n","        this.accumulator = 0;\n",L)
a("G-1941: stop w kroku cofa obraz",loop,"    if (stands) this.stood ??= this.stepMs;","    if (stands) this.stood ??= 0;",L)
a("G-1941: start w kroku niczego nie zeruje",loop,"      this.stood = null;\n      this.accumulator = 0;\n","      this.stood = null;\n",L)
a("G-1941: pętla gry nie pyta sesji",gf,"stands: () => !session.running","stands: () => false",P)
a("G-1941: zegar świata nie staje",gf,"const world = session.still ? 0 : dt;","const world = dt;",P)
a("G-1941: postacie nie stają",gf,"stepped ?? world, world","stepped ?? dt, world",P)
a("G-1941: dźwięk nie wie o postoju",gf,"  audio.hold(session.still);\n","",P)
a("G-1941: krok słychać w pauzie",gf,"session.running ? her.speed : 0","her.speed",P)
a("G-1941: czekanie na kafle to nie postój",sl,"return this.deps.screen.running && !this.holding();","return this.deps.screen.running;",P)
a("G-1941: tytuł też stoi",sl,'return (screen === "playing" || screen === "paused") && !this.running;','return !this.running;',P)
a("G-1941: okna w grze nie stawiają świata",sl,'(screen === "playing" || screen === "paused")','screen === "paused"',P)
for n,t in [("metro","this.metro.update(world);"),("drony","this.drones.update(world,"),("parking Alchemii","this.alchemia.parking.update(world,"),("kamera","this.rig.update(target, world);"),("efekty ekranu","this.fx.update(dt, world);")]:
    a("G-1941: w pauzie idzie "+n,br,t,t.replace("world","dt"),R)
for n,t in [("cząstki","this.effects.update(world);"),("błysk lufy","this.updateMuzzles(world);"),("lasery","this.lasers.update(world,"),("smugi","this.trails.update(world,"),("błysk","this.flash.life -= world;"),("efekty rozgrywki","    this.fx.update(world);"),("gradacja","this.grading.update(world);"),("linie prędkości","this.deps.speedLines.update(world);")]:
    a("G-1941: w pauzie idą "+n,fx,t,t.replace("world","dt"),R)
a("G-1941: auto w tle przejeżdża w pauzie",au+"ambience.ts","    this.nextCar += held;\n","",W)
a("G-1941: krople w pauzie",au+"room-scape.ts","    this.nextDrip += held;\n","",W)
a("G-1941: ramię W-3 w pauzie",au+"w3-scape.ts","    this.nextArm += held;\n","",W)
a("G-1941: para W-3 w pauzie",au+"w3-scape.ts","    this.nextSteam += held;\n","",W)
a("G-1941: dźwięk wstrzymany zawsze",au+"soundscape-clock.ts","const held = this.held ? since : 0;","const held = since;",W)
a("G-2091: reflektor zostaje bez dronów","packages/engine/src/renderer/drones/drone-views.ts","    this.shapes.settle();\n    this.searchlight();\n    this.drawnNear","    this.shapes.settle();\n    this.drawnNear",D)
j=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/pauza/mut-2091a.json'))
for x in j["mutacje"][:4]: a("G-2091: "+x["nazwa"],x["plik"],x["tekst"],x["zamiana"],D)
a("G-2036: admit bez wreckBefore","packages/sim/src/systems/traffic-spawn.ts"," || wreckBefore(live, v, pose, WRECK_RULES)","",T)
a("G-2036: strach w czasie świata bez zwolnienia","packages/sim/src/systems/traffic-drive.ts","st.panic.left -= dt;","st.panic.left -= ctx.dt;",K)
a("G-2037: właściciel tylko przy jednym użytkowniku",tg,"users.every((v) => v === u || isPartOf(v, u, usersOf, isHub))","users.every((v) => v === u)",SE)
a("G-2037: źródło bez zdarzeń milczy",tsel,"    const up = emits(f) ? [] : voicesOf(f);\n    if (up.length > 0) return up;","    const up: string[] = [];",SE)
a("G-2037: części właściciela milczą",tsel,"const voices = voicesOf(owner);","const voices: string[] = [];",SE)
a("G-2037: lista systemów ma części",tsel,"emits(f) || /\\/index\\.tsx?$/.test(f) || isHub(f)","emits(f) || isHub(f)",SE)
a("G-2037: część przechodzi przez hub",tg,"if (users.length === 0 || isHub(f)) return false;","if (users.length === 0) return false;",SE)
a("G-2037: część mimo źródła bez użytkowników",tg,"if (users.length === 0 || isHub(f)) return false;","if (isHub(f)) return false;",SE)
a("G-2037: pętla poza całością jest częścią",tg,"  return reached;\n};\n\n/** The one source","  return true;\n};\n\n/** The one source",SE)
json.dump(dict(opis="Pauza bez drgania (G-1941), reflektor drona (G-2091), sceny ruchu (G-2036), wybór testów ruchu (G-2037)",testy=P,mutacje=m),open("docs/mutacje/pauza.json","w"),ensure_ascii=False,indent=1)
open("docs/mutacje/pauza.json","a").write("\n"); print(len(m))