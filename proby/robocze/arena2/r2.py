import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
def r(p,*ps):
    t=open(p,encoding='utf-8').read()
    for a,b in ps:
        assert t.count(a)==1,(p,a,t.count(a)); t=t.replace(a,b)
    open(p,'w',encoding='utf-8').write(t)
r('docs/agenci-kroki/zdjecia.md',
("- Ten sam adres daje te same klatki co do kroku symulacji, a postacie co do piksela. Różnić się może tylko układ poziomych pasów w błysku po ciosie w Seki: liczy je zegar strony, więc zależą od tego, co grało przed tą sytuacją.",
"- Ten sam adres daje te same kroki symulacji: pozycje, zwroty i trafienia. Obraz nie jest powtarzalny co do piksela, więc dwóch pasków nie porównuj różnicą pikseli. Bez żadnej zmiany w kodzie różniły się: oczy (faza mrugnięcia zależy od tego, co grało wcześniej, bo model wraca z puli z licznikiem swojej twarzy), piksele na sylwetce Hebi w `cios` między dwoma uruchomieniami (160–370 na klatkę, przyczyna nieznana) i poziome pasy w błysku po ciosie w Seki (liczy je zegar strony)."),
("w jednym poleceniu 8–12 s na pasek.","w jednym poleceniu 8–12 s na pasek. Czas zależy od obciążenia maszyny: przy obciążeniu 11 następna sytuacja zajęła 14,5–18,8 s."))
r('docs/adr/0144-arena-mechanik.md',
("- Strona czeka na pliki strojów","- Powtarzalna jest symulacja, a nie każdy piksel: oczy, sylwetka Hebi i pasy w błysku różnią się między otwarciami (`docs/agenci-kroki/zdjecia.md`). Twarz trzyma licznik mrugnięć w modelu, który wraca z puli silnika; strona nie ma jak go wyzerować bez zmiany w `engine`.\n- Strona czeka na pliki strojów"),
("| 14–16 s |","| 14–16 s, przy obciążeniu maszyny 11: 14,5–18,8 s |"))
r('packages/app/src/arena/arena-main.ts',
("  // The engine's own chance (a face's blinks), the same in every run of the page's situation.\n",
"  // The engine's own chance, from the situation's seed. The eyes still differ between two openings: a model comes back\n  // from the engine's pool with its face's count to the next blink, and the chance it was made with.\n"),
("  // The grain is drawn","  // The grain is drawn") if False else ("held, the same moment is the same picture.","held, it adds no difference between two pictures of a moment."))
r(S+'pr-arena-2.md',
("| 14–16 s |","| 14–16 s, na obciążonej maszynie do 18,8 s |"),
("- **Powtarzalność:** dwa biegi dają","- **Powtarzalność symulacji** (nie obrazu co do piksela, patrz niżej): dwa biegi dają"),
("Trafienia wypadają dokładnie w klatkach paska.","Trafienia wypadają dokładnie w klatkach paska. Sytuacja startuje o podanej godzinie i w trzeciej osobie."),
("## Czego nie sprawdzono\n- Poziome pasy w błysku po ciosie w Seki liczy zegar strony, więc mogą się różnić między biegami. Postacie są wtedy takie same co do piksela.\n",
"""## Co się nie powtarza na obrazie
Kroki symulacji są te same, ale dwóch pasków nie da się porównać różnicą pikseli:
- **Oczy:** faza mrugnięcia zależy od tego, co grało wcześniej na tej stronie. W 3 z 14 otwarć `stop` oczy Seki różniły się w 4 klatkach (70–568 px). Model wraca z puli silnika z licznikiem swojej twarzy, a strona nie wyzeruje go bez zmiany w `engine`.
- **Hebi w `cios`:** między dwoma uruchomieniami 160–370 px na jego sylwetce w każdej klatce. Pozy i chwila ciosu okiem bez różnic, przyczyna nieznana.
- **Błysk po ciosie w Seki:** układ poziomych pasów liczy zegar strony.

## Czego nie sprawdzono
"""))
r('packages/app/test/arena-situations.test.ts',
('import { ArenaRun } from','import { ArenaRun, arenaSimulation } from'),
('describe("the pictures of a situation", () => {','''it.each([0, 13, 23])("starts at %i o'clock, in third person", (hour) => {
  const { clock, domain } = arenaSimulation(SITUATIONS.stop, { hour });
  expect({ seconds: clock.seconds, camera: domain.preferences.cameraMode }).toEqual({ seconds: hour * 3600, camera: "TPP" });
});

describe("the pictures of a situation", () => {'''))
p='docs/mutacje/adr0144-arena-2.json'
t=open(p,encoding='utf-8').read(); d=json.loads(t)
T=["packages/app/test/arena-situations.test.ts"]; F="packages/app/src/arena/arena-run.ts"
d['mutacje']+=[dict(nazwa="godzina sytuacji zawsze 13",plik=F,tekst="seconds: hour * 3600",zamiana="seconds: 13 * 3600",testy=T,oczekiwanie="pada"),
dict(nazwa="sytuacja startuje w pierwszej osobie",plik=F,tekst='cameraMode: "TPP" as const',zamiana='cameraMode: "FPP" as const',testy=T,oczekiwanie="pada")]
open(p,'w',encoding='utf-8').write(json.dumps(d,ensure_ascii=False,indent=1)+('\n' if t.endswith('\n') else ''))
