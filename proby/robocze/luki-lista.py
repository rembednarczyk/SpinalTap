import json
sim='packages/sim/src/'; eng='packages/engine/src/'
L=[
("G-2266 skok bez osi x",sim+"presentation/arrivals.ts","Math.hypot(at.x - was.x, at.z - was.z) > ARRIVALS_JUMP","Math.abs(at.z - was.z) > ARRIVALS_JUMP"),
("G-2264 torba bez miejsca blasku",eng+"renderer/prop-views.ts","[light(glow, prop.glowing, [at])]","[light(glow, prop.glowing, [])]"),
("G-2264 szyld sądzony w miejscu zawieszenia",eng+"renderer/prop-views.ts","[light(glow, prop.glowing, [glowCentre(prop, at)])]","[light(glow, prop.glowing, [at])]"),
("G-2270 skok dopiero od 90 m",eng+"renderer/alchemia/alchemia-view.ts","EYE_JUMP = 30;","EYE_JUMP = 90;"),
("G-2270 neony lokali poza Alchemią",eng+"renderer/alchemia/alchemia-geometry.ts",", ...own(venueSigns));",");"),
("G-2270 dach bez nawierzchni",eng+"renderer/alchemia/alchemia-geometry.ts","p2Outside, roofPaving)","p2Outside)"),
("G-2258 cegła czerwonego domu bez przyciemnienia nocą",eng+"npr/wall-wear.ts","mix(wearKiln, wearEmber.a, ember) * seen","wearKiln * seen"),
("G-2258 odległość od dzielnicy z ostatniego kafla",sim+"content/lublin/wall-state.ts","Math.min(off.get(district) ?? STATE_EASE, d)","d"),
("G-2258 stan z pierwszego rogu domu",eng+"renderer/mapcity/town-walls.ts","const c = centroid(b.ring);","const c = b.ring[0]!;"),
("G-2258 piętra bez zapasu",eng+"renderer/mapcity/town-walls.ts","f.storey + 0.05)","f.storey)"),
("G-2258 kolor ściany z mapy pominięty",eng+"renderer/mapcity/facade-frame.ts",", ...(b.mapped?.wallColour ? { colour: b.mapped.wallColour } : {})",""),
("G-2159 dalsze auto ma pierwszeństwo",sim+"systems/traffic-bodies.ts","return atA < atB;","return atA > atB;"),
("G-2159 przechodzień wolniej wraca na trasę",sim+"systems/ai/crowd-walk.ts","const HURRY = 1.6;","const HURRY = 1.2;"),
("G-2159 bar Fumiko z towarem Oyajiego",sim+"content/alchemia/market.ts",'shopId: "yatai", dialogueId: "fumiko"','shopId: "oyaji", dialogueId: "fumiko"'),
("G-2159 Hideo wychodzi 2 min później",sim+"content/schedules.ts","at: hm(7, 30)","at: hm(7, 32)"),
("G-2159 do baru o 23:30",sim+"content/contract-plans.ts","DRINKER_FROM = 22 * 60;","DRINKER_FROM = 23 * 60 + 30;"),
("G-2159 grunt schodów do P-2 na opak",sim+"content/alchemia/p2.ts","Math.floor((x - s.minX) / s.going) + 1)","Math.floor((s.maxX - x) / s.going) + 1)"),
("G-2159 grunt schodów do P-2 metr wyżej",sim+"content/alchemia/p2.ts","return P1.floor - Math.min(","return P1.floor + 1 - Math.min("),
("G-2159 grunt schodów do P-2 trzy razy bardziej stromy",sim+"content/alchemia/p2.ts","/ s.going) + 1) * P2_STAIR_RISE;","/ s.going) + 1) * 3 * P2_STAIR_RISE;"),
("G-2159 stopnie do P-2 na opak",sim+"content/alchemia/p2.ts","P1.floor - k * P2_STAIR_RISE","P1.floor - (s.risers - k) * P2_STAIR_RISE"),
("G-2159 stopnie do P-2 metr wyżej",sim+"content/alchemia/p2.ts","P1.floor - k * P2_STAIR_RISE","P1.floor + 1 - k * P2_STAIR_RISE"),
("G-2159 stopnie do P-2 trzy razy bardziej strome",sim+"content/alchemia/p2.ts","P1.floor - k * P2_STAIR_RISE","P1.floor - k * 3 * P2_STAIR_RISE"),
("G-2159 za autem gracza 40 m za wcześnie",sim+"systems/traffic-player-cars.ts","safeSpeed(fwd - half.l - ext,","safeSpeed(fwd - half.l - ext - 40,"),
("G-2159 za autem gracza 40 m za późno",sim+"systems/traffic-player-cars.ts","safeSpeed(fwd - half.l - ext,","safeSpeed(fwd - half.l - ext + 40,"),
("G-2159 doganianie planu dnia 1,39 m/s",sim+"systems/ai/civilian-ai-system.ts","CIVILIAN_SCHEDULE_SPEED = 1.6;","CIVILIAN_SCHEDULE_SPEED = 1.39;"),
("G-2159 lastKnown wyzerowane przy wczytaniu",sim+"world/factory.ts","e.ai.lastKnown = s.lastKnown ? { ...s.lastKnown } : null;","e.ai.lastKnown = null;"),
("G-2159 cel idzie do baru 1,2 m/s",sim+"content/contract-plans.ts","    speed: 1.6,","    speed: 1.2,"),
("G-2159 błąd kafla bez nazwy chunku",sim+"content/lublin/tile-registry.ts","new Error(`chunk ${id}: its tile","new Error(`a chunk: its tile"),
]
import re,sys
bad=0
for n,p,a,b in L:
    c=open(p).read().count(a)
    if c!=1: print(c,n); bad=1
json.dump({"opis":"Luki z G-2270, G-2266, G-2264, G-2258 i G-2159 na main przed dopisaniem testów","mutacje":[{"nazwa":n,"plik":p,"tekst":a,"zamiana":b,"oczekiwanie":"przechodzi"} for n,p,a,b in L]},open(sys.argv[1],'w'),ensure_ascii=False,indent=2)
print(len(L),bad)
