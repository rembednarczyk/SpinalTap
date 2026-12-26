import json
A="packages/app/src/arena/"; T="packages/app/test/"
calls=T+"arena-calls-session.test.ts"; sit=T+"arena-situations.test.ts"; quiet=T+"arena-quiet.test.ts"; boot=T+"boot.test.ts"; world=T+"world-calls-session.test.ts"; pod="tools/zdjecia/test/podglad.test.ts"
M=[]
def m(n,f,a,b,t): M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=[t],oczekiwanie="pada"))
R=A+"arena-run.ts"
m("arena rysuje stan sprzed kroku",R,"drawWorld(this.view, this.sim, 1)","drawWorld(this.view, this.sim, 0)",calls)
m("arena bez pogody",R,"    this.weather.frame();\n","",calls)
m("arena bez pory dnia",R,"    this.light.frame(this.sim.clock);\n","",calls)
m("arena bez efektów walki",R,"    presentCombat(ctx);\n","",calls)
m("arena bez efektów świata",R,"    presentWorld(ctx);\n","",calls)
m("arena nie czyści renderera",R,"    this.view.reset();\n","",calls)
m("arena bez trybu kamery",R,"    render.setCameraMode(this.sim.domain.preferences.cameraMode);\n","",calls)
m("inna pogoda",R,'typicalWeather("clear")','typicalWeather("rain")',calls)
m("ziarno z adresu zignorowane",R,"Simulation.create({ seed, chunks })","Simulation.create({ seed: s.seed, chunks })",sit)
m("Hebi poza zasięgiem ciosu",A+"situations.ts",'x: 1.3, z: CLIMB_Z','x: 2.6, z: CLIMB_Z',sit)
m("klatka obok trafienia",A+"situations.ts","0.65, 0.75, 0.9","0.65, 0.77, 0.9",sit)
m("klatka kroku o jeden dalej",A+"situations.ts","acts[step - 1]","acts[step]",sit)
m("skręt w lewo",A+"situations.ts","{ lookYaw: turn / n }","{ lookYaw: -turn / n }",sit)
m("nazwa z prototypu jest sytuacją",A+"situations.ts","Object.hasOwn(TABLE, name)","name in TABLE",sit)
m("kamera z lewej",A+"arena-camera.ts","yaw + Math.PI / 2","yaw - Math.PI / 2",sit)
m("kamera nie wznosi się nad schody",A+"arena-camera.ts",", at.y + ANKLE_Y + slope * distance","",sit)
m("kamera nie wznosi się nad ziemię pod sobą",A+"arena-camera.ts"," floorAt(x, z) + EYE_CLEAR,","",sit)
m("schody bez wysokości stopnia",A+"arena-camera.ts","(over + STEP_HIGH) / s","over / s",sit)
m("schody za krótkie",A+"place.ts","const LANDING_FROM = 16","const LANDING_FROM = 12",sit)
m("żądanie skończone z pierwszą odpowiedzią",A+"quiet.ts","        .clone()\n        .arrayBuffer()\n","        .clone()\n        .text.call(new Response())\n",quiet)
m("nieudane żądanie wisi",A+"quiet.ts","    } catch (e) {\n      open--;","    } catch (e) {",quiet)
m("cisza liczona z przerwami",A+"quiet.ts","busy() ? 0 : calm + 1","busy() ? calm : calm + 1",quiet)
B="packages/app/src/boot.ts"
m("adres areny otwiera grę",B,'has("arena")','has("arenaa")',boot)
m("gra ładuje arenę",B,'() => import("./main")','async () => (await import("./arena/arena-main"), import("./main"))',boot)
D="packages/app/src/presenters/time-of-day.ts"
m("po wczytaniu udaje, że wysłano pełny dzień",D,"  reset(): void {\n    this.sent = null;","  reset(): void {\n    this.sent = 1;",world)
P="tools/zdjecia/src/podglad.ts"; K="tools/zdjecia/src/pasek.ts"
m("pasek w innej godzinie niż 13",P,"v.godzina ?? 13","v.godzina ?? 22",pod)
m("arena bierze godzinę 24",P,"hour < 24","hour <= 24",pod)
m("arena bierze godzinę ujemną",P,"hour >= 0 && ","",pod)
m("adres dla areny zgubiony",P,'params: v.parametry ?? ""','params: ""',pod)
m("jedna kamera na pasku",K,'[["bok", "z boku"], ["przod", "z przodu"]]','[["bok", "z boku"], ["bok", "z przodu"]]',pod)
m("godzina paska zgubiona",K,"arena.open(situation, { hour })","arena.open(situation, { hour: 13 })",pod)
G="tools/zdjecia/src/game.ts"
for a in ("150_000","900_000"):
    M.append(dict(nazwa="START_MS "+a+": limit czekania na start przeglądarki, nie próg gry; bez przeglądarki nic go nie widzi",plik=G,tekst="START_MS = 300_000",zamiana="START_MS = "+a,testy=[pod],oczekiwanie="przechodzi"))
m("arena bez podanej sytuacji w innej godzinie",A+"arena-address.ts",'params.get("godzina") ?? NOON','NOON',sit)
M.append(dict(nazwa="STRIDE gęściej: kamera pyta o podłogę częściej, wynik ten sam",plik=A+"arena-camera.ts",tekst="const STRIDE = 0.1",zamiana="const STRIDE = 0.05",testy=[sit],oczekiwanie="przechodzi"))
m("STRIDE rzadziej: słupek przeoczony",A+"arena-camera.ts","const STRIDE = 0.1","const STRIDE = 0.3",sit)
json.dump(dict(opis="ADR-0144 krok 2: strona areny, sytuacje, wywołania rendera zgodne z grą, pasek klatek",testy=[calls,sit,quiet,boot,world,pod],mutacje=M),open("docs/mutacje/adr0144-arena-2.json","w"),ensure_ascii=False,indent=1)
import os
for x in M:
    c=open(x["plik"]).read().count(x["tekst"])
    if c!=1: print(c,x["nazwa"])
