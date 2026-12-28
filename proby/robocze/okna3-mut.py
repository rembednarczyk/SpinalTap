import json
sim='packages/sim/'; ui='packages/ui/'; app='packages/app/'
thin=[sim+'test/push-thin-wall.test.ts']; ref=[app+'test/prompt-refusal-ui.test.tsx']; save=[app+'test/save-refused-session.test.ts']; ring=[app+'test/import-over-ring.test.ts']; sc=[ui+'test/pad-scroll.test.ts']; win=[ui+'test/pad-windows.test.tsx']
M=[]
def m(n,f,a,b,t):
    s=open(f).read(); assert s.count(a)==1,(n,s.count(a)); M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie='pada'))
bc=sim+'src/world/vehicle/beside-car.ts'
m('G-2172: tylko koniec drogi',sim+'src/systems/traffic-push.ts','if (fitsAlong(gaps, from, to)) return;','if (gaps.every((g) => g(to) >= Math.min(BODY, g(from)))) return;',thin)
m('G-2172: szukanie miejsca patrzy na punkt, nie na drogę',bc,'inWay.every((w) => leastAlong(w.g, from, at(mid)) >= w.near)','inWay.every((w) => w.g(at(mid)) >= w.near)',thin)
m('G-2172: przeszkoda na drodze liczona na jej końcu',bc,'(leastAlong(g, from, at(push.depth)) < near[k]!','(g(at(push.depth)) < near[k]!',thin)
m('G-2172: ześlizg przez cienką ścianę',bc,'aside && !gaps.some((g) => goesThrough(g, from, aside)) ? aside','aside ? aside',thin)
m('G-2172: ześlizg tylko całkiem wolną drogą',bc,'!gaps.some((g) => goesThrough(g, from, aside))','gaps.every((g, k) => leastAlong(g, from, aside) >= near[k]!)',thin)
pr=app+'src/presenters/prompt.ts'
for k in ['EXIT_SHUT_PROMPT, NO_ROOM_PROMPT, DOOR_LOCKED_PROMPT']:
    for d,r in [('wysiadanie','NO_ROOM_PROMPT, DOOR_LOCKED_PROMPT'),('ciało','EXIT_SHUT_PROMPT, DOOR_LOCKED_PROMPT'),('drzwi na kod','EXIT_SHUT_PROMPT, NO_ROOM_PROMPT')]:
        m('G-2171: odmowa bez wpisu: '+d,pr,'new Set(['+k+'])','new Set<string>(['+r+'])',ref)
m('G-2171: każda podpowiedź odmową',pr,'key !== null && REFUSALS.has(key)','key !== null',ref)
m('G-2171: HUD z klawiszem',ui+'src/hud/hud.tsx','{!touch && !refused && <kbd>','{!touch && <kbd>',ref)
aa=ui+'src/touch/action-arc.tsx'
m('G-2171: „Użyj” po odmowie gaśnie z opóźnieniem',aa,'return refusal ? null : (prompt ?? held);','return prompt ?? held;',ref)
m('G-2171: stare „Użyj” wraca po odmowie',aa,'    if (refusal) {\n      setHeld(null);\n      return;\n    }\n','',ref)
m('G-2171: „Użyj” przy odmowie',aa,'(s.promptRefused ? null : s.prompt)','s.prompt',ref)
se=app+'src/presenters/save-error.ts'
m('G-2008: surowy błąd po przeczytaniu zapisu',se,'if (!read) return errorWords(error);','return errorWords(error);',save)
m('G-2008: pamięć bez swoich słów',se,'if (!read) return errorWords(error);','',save)
m('G-2008: powód bez konsoli',se,'  console.error(error);\n  return translate(locale, "save.notRestored");','  return translate(locale, "save.notRestored");',save)
m('G-2008: uszkodzony plik jak każdy inny',se,'  if (error instanceof CorruptSaveError) return translate(locale, "save.corruptFile");\n','',save)
sl=app+'src/session-loop.ts'
m('G-2166: tytuł bez miasta',sl,'else if (this.deps.screen.screen === "title")','else if (this.deps.screen.screen === "title" && !holding)',ring)
m('G-2166: miasto także z brakujących kafli',sl,', (at) => this.deps.tiles!.holds(at));',');',ring)
m('G-2166: brakujące kawałki liczone jak obecne',sim+'src/presentation/scenery-sync.ts','if (isIn !== want && (isIn || !lacks))','if (isIn !== want)',ring)
ps=ui+'src/menus/pad-scroll.ts'
m('G-2170: krok przewijania × 0,5',ps,'const STEP = 1 / 2;','const STEP = 1 / 4;',sc)
m('G-2170: krok przewijania × 3',ps,'const STEP = 1 / 2;','const STEP = 3 / 2;',sc)
m('G-2170: zaokrąglenie 0',ps,'const ROUNDING = 1;','const ROUNDING = 0;',sc)
m('G-2170: zaokrąglenie × 3',ps,'const ROUNDING = 1;','const ROUNDING = 3;',sc)
n=ui+'src/menus/use-screen-nav.ts'
m('G-2170: tekst z przyciskiem w widoku też przystankiem',n,' && ![...el.querySelectorAll(FOCUSABLE)].some((b) => inSight(b, el))','',sc)
m('G-2170: tekst bez przewijania przystankiem',n,'(scrollsOn(el, "down") || scrollsOn(el, "up"))','true',sc)
m('G-2170: strzałki klawiatury przewija gra',n,'if (!native) scrollStep(text, dir);\n    return !native;','scrollStep(text, dir);\n    return true;',sc)
m('G-2170: przycisk daleko w tekście od razu',n,' || pastStep(to, text, dir)','',sc)
m('G-2170: z tekstu od przycisku, który zniknął z widoku',n,'focused !== text && inSight(focused, text) ? nearest(focused, items) : nearest(text, items)','nearest(focused, items)',sc)
m('G-2170: z tekstu nie do przycisku w widoku',n,'focused === text ? (dir === "down" ? shown[0] : shown.at(-1)) : nearest','focused === text ? undefined : nearest',sc)
m('G-2170: pierwszy klawisz nie przewija',n,'  if (to?.matches(SCROLLER) && (dir === "up" || dir === "down")) scrollStep(to, dir);\n','',sc)
m('G-2170: telefon bez strzałek',ui+'src/phone/phone.tsx','data-testid="phone" data-pad-nav>','data-testid="phone">',win)
m('G-2170: ekran postaci bez strzałek',ui+'src/menus/character-screen.tsx','<div className="cscreen__body" data-pad-nav>','<div className="cscreen__body">',win)
m('G-2170: telefon zaczyna od zamknięcia',ui+'src/phone/phone.tsx','                  data-pad-first={current?.from === th.from ? "" : undefined}\n','',win)
m('G-2170: pusty telefon zaczyna od zamknięcia',ui+'src/phone/phone.tsx','first={phone.threads.length === 0}','first={false}',win)
kf=ui+'src/menus/use-kept-focus.ts'
m('G-2170: fokus ginie z przyciskiem',kf,'      focusNearest(panel, box);\n','',win)
m('G-2170: trzymany Enter naciska dalej',kf,'else if (held && e.key === "Enter") e.preventDefault();','',win)
m('G-2170: fokus wraca, choć gracz go zdjął',kf,'document.activeElement !== last.el) last = null;','document.activeElement !== last.el) return;',win)
m('G-2170: fokus zabrany stamtąd, gdzie jest',kf,'if (at && at !== document.body && at !== last.el) return;','',win)
m('G-2170: kiosk nie przewija za końcem listy',ui+'src/metro/use-metro-kiosk.ts','dir === 1 ? "down" : "up"','"up"',win)
json.dump(dict(opis='Okna na strzałki i pada, odmowa bez klawisza, dosunięcie przez ścianę, tytuł bez kafla, błąd zapisu: G-2170, G-2171, G-2172, G-2166, część G-2008. Każda poprawka cofnięta osobno, progi w obie strony.',mutacje=M),open('docs/mutacje/okna-strzalki.json','w'),ensure_ascii=False,indent=2)
open('docs/mutacje/okna-strzalki.json','a').write('\n'); print(len(M))
