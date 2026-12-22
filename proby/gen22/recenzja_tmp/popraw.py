F='docs/adr/0132-generator-postaci-z-szesciu-widokow.md'
s=open(F,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
# decyzje użytkownika
r('- **22.12, ta wersja ADR-u:**','''- **22.12, po pierwszych arkuszach:** „Super, modele idą w dobrą stronę i zgadzam się z uwagami, pracujemy dalej”. Uwagi: nowa głowa w stylu z grafik; zaokrąglona, podzielona dłoń; siłownik poza pachą; kable na łańcuchu `J_Sec_*`; łączenie materiałów do 5 jest warunkiem odbioru.
- **22.12, cieniowanie:** „Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek, czekam na Seki”. To kierunek, a nie przyjęcie postaci ani zgoda na zmianę renderu całej gry (pytanie 3).
- **22.12, Seki:** użytkownik zamówił próbę jej twarzy w trzech wariantach (w toku). Styl całej obsady jest otwarty do jej wyniku (pytanie 1).
- **22.12, ta wersja ADR-u:**''')
# test oka
r('po jednym sędzim na wariant.','po jednym sędzim na wariant. Wady wstawił i ocenił ten sam model.')
r('| próg IoU ≥ 90% | 0 | 10 | 0 |','| próg IoU ≥ 90% (najgorszy z sześciu paneli arkusza; odległości konturów nie mierzono) | 0 | 10 | 0 |')
r('Pojedynczego obrazu nieznanej postaci nikt jeszcze nie sprawdził.','Pojedynczego obrazu nieznanej postaci nikt jeszcze nie sprawdził, tak samo krzywych ust i zamiany lewej strony z prawą.')
r('i na obrazie wyglądało to dobrze.','i na obrazie wyglądało to dobrze. Odwrotnie też się zdarzyło: pomiar przepuścił siłownik, który niczego nie pchał, i bark bez podparcia, a wykrył je krytyk oglądający obraz.')
r('Czyta się jako starszy ripperdoc, także w cieniowaniu przybliżonym do gry.','Czyta się jako starszy ripperdoc, także w cieniowaniu przybliżonym do gry, ale raczej na 50–55 lat niż na zamierzone ok. 60.')
r('Każda miała jeden materiał i ten sam skrót siatki w dwóch procesach.','Części mechaniczne w geometrii mieszczą się w jednym materiale i mają ten sam skrót siatki w dwóch procesach. Niezależny krytyk dał tej wersji 6/10 (ręka), 6/10 (kręgosłup) i 3/10 (głowa i szyja). **Wersja 2** po krytyce (4900 / 1420 / 5532, kręgosłup w teksturze 1892) ma siłownik łokcia, który działa, dłoń z dwóch płyt i duży moduł w miejscu ucha; ocenił ją tylko autor. Budowa idzie z wersji 2.')
r('Nic z tego nie działało jeszcze w grze ani w animacji.','Nowej głowy i mechaniki nikt jeszcze nie sprawdził w grze ani w animacji.')
r('są dwie miny z sześciu kształtów silnika.','są dwa kształty z sześciu, których używa silnik (`blink` i `a`), a kreska powieki przy mrugnięciu jest za gruba.')
r('ok. 45 pikseli wysokości w 1280 × 720','ok. 50–57 pikseli wysokości w 1280 × 720 (obliczone dla 1,6–1,86 m)')
# decyzja
r('zostaje w raporcie dla każdego widoku razem z konturem w milimetrach i przypisaniem błędu do części. Próg 90% jest informacją (użytkownik, 22.12).','zostaje w raporcie dla każdego widoku razem z konturem w milimetrach i przypisaniem błędu do części. Próg 90% jest informacją (użytkownik, 22.12), tak samo próg konturu 10 mm.')
r('Skóra i ubranie mają płynne przejście w stawie, najwyżej 4 kości na wierzchołek.','Skóra i ubranie mają płynne przejście w stawie: wagi ze wzoru (smoothstep w strefie 0,5 promienia części od stawu, bez wag automatycznych Blendera), najwyżej 4 kości na wierzchołek, kwantowane do 1/255 i normalizowane. Bark stroi się pod rękę opuszczoną, bo tak gra pokazuje postać prawie zawsze.')
r('Kable dłuższe niż odstęp gniazd dostają łańcuch `J_Sec_*`, bo na samych wagach rozciągały się 2,6 raza.','Masy liczy się z gęstości 1000 kg/m³ dla 14 cząstek ragdolla, zamiast stałych `MASS` i `RADIUS`. Kable dostają łańcuch `J_Sec_*` (parametry w `VRMC_springBone`), bo przy pochyleniu o 60° na samych wagach najgorszy odcinek rozciąga się do 2,6 raza (wersja 2: do 2,9).')
r('na ubraniu i dodatkach. Twarz jest','na ubraniu i dodatkach: widok liczy się z wagą `max(0, n · d)^4` i testem głębi, a detal to iloraz względem średniej barwy roli, przycięty do 0,6–1,4. Twarz jest')
# konstrukcja mechaniki
r('- Najmocniejszy tekst o protezie','''- **Reguły konstrukcji (z prób, wersja 2):** siłownik przechodzi przez staw i ma dwa sworznie po jego przeciwnych stronach; część zaczyna się i kończy płytą albo kołnierzem; jedna duża bryła czytelna z 10 m (na głowie od ok. 70 mm); jedna szczelina z geometrii na skorupę i najwyżej dwie linie w teksturze; skorupa o 12–15 jednostek L ciemniejsza od skóry; skóra pod częścią znika, a brzeg cięcia ma osłonę. Siłownik łokcia i naramiennik potrzebują trzech kości pomocniczych na rękę, które dziś porusza tylko skrypt Blendera. Czy liczy je gra, czy klipy, rozstrzyga próba w Babylonie przed pierwszą postacią z protezą ręki.
- Najmocniejszy tekst o protezie''')
r('ich plan dnia już istnieje (`schedules.ts`), więc zamożność widać po tym, gdzie i kiedy są.','siedmioro z nich ma gotowy plan dnia (`schedules.ts`, lista w `docs/backlog.md`), więc zamożność widać po tym, gdzie i kiedy są.')
# narzędzia
r('co najmniej 27 z 30 trafień (propozycja)','co najmniej 27 z 30 trafień i najwyżej 1 fałszywy alarm na 12 czystych (propozycja)')
# etapy
r('przeniesienia ich do `tools/blender/characters/` z testem bajtów.','przeniesienia ich do `tools/blender/characters/` z testem bajtów. **Najpierw trzeba je zapisać na gałęzi:** bez tego przepadną razem z kontenerem.')
r('dalsze elementy K1–K6, wersje dla tła (K7), styl `wampiry`.','dalsze elementy z 19.12 (K1 fryzury, K2 dłonie z chwytami, K3 ubranie warstwami, K4 mimika, K5 akcesoria i implanty, K6 buty, K7 wersje dla tła w 512 px), styl `wampiry`.')
# wartości
r('| materiały | do 6: skóra z twarzą, oczy, włosy, góra, dół, mechanika z dodatkami | propozycja; w próbie wyszło 17, `ganger.vrm` ma 15 |','| materiały | do 5: `_SKIN` (z twarzą), `_HAIR`, `Tops`, `Bottoms` i jeden bez roli (oczy, mechanika, dodatki) | liczba uzgodniona z użytkownikiem 22.12; podział to propozycja bez próby: w próbie wyszło 17, `ganger.vrm` ma 15 |')
r('| do 4000 | pomiar 4884 minus','| do 4000 | pomiar 4884 (wersja 2: 4900) minus')
r('do 1 cm w klipach gry; do 2 cm od podłogi | propozycja bez pomiaru; próba: łokieć 0 do 120°, bark do 13 mm przy ręce opuszczonej o 78° |','do 1 cm w klipach gry; do 2 cm od podłogi | propozycja bez pomiaru; próba: łokieć 0 do 120°, przy ręce opuszczonej o 78° 13 mm, w wersji 2 7,6 mm |')
r('8 mm z 3 m, 24 mm z 10 m','8 mm z 3 m, 26 mm z 10 m')
r('kręgosłup z tyłu 5890 / 547 / 81, same gniazda głowy 201 / 13 / 1. Wszczep Moriego działa więc w rozmowie, a z ulicy rozpoznaje się go po sylwetce i fartuchu.','kręgosłup z tyłu 5890 / 547 / 81, same gniazda głowy 201 / 13 / 1. Wersja 2: 10 817 / 771 / 87, 7521 / 676 / 103 i 1411 / 119 / 16. Drobne gniazda z 10 m znikają, a moduł w miejscu ucha jest tam małą plamą, więc Moriego z ulicy rozpoznaje się po sylwetce i fartuchu. Wszczepu z próby głowy nikt z tej odległości nie mierzył.')
# przyjęcie
r('- **E0:** test obsady pada','- **P1:** próg w „Zamożność a wszczepy”. **E0:** test obsady pada')
r('skóra zostaje; żaden kolor bazowy','skóra zostaje; najwyżej 5 materiałów i 1,6 MiB; żaden kolor bazowy')
r('Bez tego nie ma trzeciej.','Bez tego nie ma trzeciej. **E8b (każda postać):** warunki E3b, E4, E6 i E7 na jej pliku, trafiony wiek i rola z tabeli celów, zgoda użytkownika na zrzucie z gry; po ósmej test rozpoznania 8 portretów i 8 sylwetek.')
r('siłownik wchodzi w pachę powyżej 70°. Przesunąć siłownik albo skrócić skorupę;','powyżej 70° siłownik wchodził w pachę (wersja 1), a w wersji 2 skorupa wchodzi w koszulkę. Skrócić skorupę albo zmienić jej kształt;')
# pytania
r('ocena, czy odświeżyć Seki. Skutek:','ocena, czy odświeżyć Seki. Część o Seki czeka na wynik próby jej twarzy w trzech wariantach. Skutek:')
r('nawet Seki bez zmiany modelu. **Rekomendacja:** tak, osobnym ADR-em, po zrzucie z E3b.','nawet Seki bez zmiany modelu (ocena okiem na arkuszach). Kierunek użytkownik już wskazał 22.12; otwarta jest zgoda na zmianę w całej grze. **Rekomendacja:** tak, osobnym ADR-em, po próbie w prawdziwym renderze i zrzucie z E3b.')
r('bez zmiany jej modelu. Skutek: migawka','a o reszcie jej wyglądu zdecydować po próbie twarzy. Skutek: migawka')
open(F,'w',encoding='utf8').write(s)
F='.claude/skills/generator-postaci/SKILL.md'
s=open(F,encoding='utf8').read()
r('(w próbie 22.12 przepuścił 10 z 10 wsadzonych wad)','(w próbie 22.12 każda z 10 wsadzonych wad miała IoU co najmniej 98,79 %, więc przeszłaby próg 90 %; konturu nie mierzono)')
open(F,'w',encoding='utf8').write(s)
