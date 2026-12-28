p='/tmp/claude-0/s/999399459739/scratchpad/pr-tulow.md'
s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def cut(a,b,new):
    """Od `a` do `b` (bez b) wstawia new."""
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
r('zdrowa postać z wolnymi rękami, w przód i w bok. Celowanie, broń w dłoni, niesienie, osłona, czynności, postój, kucanie, chód tyłem i ranni zostają jak były.',
  'zdrowa postać z wolnymi rękami, w przód i w bok (także z telefonem i papierosem w chodzie). Celowanie, broń w dłoni, niesienie, osłona, czynności na miejscu, postój, kucanie, chód prosto w tył i ranni od `hurt` 0,5 zostają jak były. Pomiędzy przejście jest płynne: lekko ranny (`hurt` 0,3) ma 35% udziału klipu (kości do 19 cm od main), a chód w tył po skosie 50% (do 38 cm).')
cut('## Pomiary rąk po scaleniu z main','**Warunek niespełniony','''## Pomiary rąk
Dłoń wobec skóry: Seki, 35 postaci z `cast` oraz trzy pozostałe wpisy manifestu z własnym plikiem lub wyglądem (`ganger`, czyli wróg, `fixer`, `ripperdoc`). Każda klatka 1/60 s przez cały krok, w dwóch przesunięciach fazy. Przechodnie używają tych samych plików co obsada; z nich sprawdzona jest tylko `civilian.vrm`.
| dłoń w skórze, najgłębiej | Seki i `cast` (36) | `ganger` | `fixer` | `ripperdoc` |
|---|---|---|---|---|
| chód 1,4 m/s | 0 mm | 3,3 mm | 5,8 mm | 5,9 mm |
| chód 1,0-1,8 m/s | 0,1 mm (Genzo przy 1,0), reszta 0 | 3,3-4,5 mm | 5,0-5,8 mm | 4,7-5,9 mm |
| bieg 3,5 i sprint 5,5 m/s | 0 mm | 0 mm | 0 mm | 0 mm |

| najmniejszy odstęp dłoni od skóry | Seki i `cast` (36) | trójka |
|---|---|---|
| chód 1,4 m/s | od 0,1 mm (Genzo) do 29 mm (Ume) | 0 |
| bieg 3,5 m/s | od 13 mm (Ume) do 46 mm (Sachiko) | 9-20 mm |
| sprint 5,5 m/s | od 30 mm (Ume) do 79 mm (Goro) | 53-63 mm |

**Znana wada: `ganger`, `fixer` i `ripperdoc` w chodzie wkładają dłoń w skórę**, w 3-10 z 68 klatek kroku. Na main wróg ma w chodzie 0 mm i odstęp 1,9-9,8 mm. Przyczyna sprawdzona próbą: `fitUpper` działa, zanim postać dostanie chód swojej płci, a rig tej trójki jest męski już przy budowie. Ich ręce są więc dopasowane na klipie mężczyzn (odsunięcie w chodzie -2,9 do -3,4 stopnia), a reszty obsady na klipie kobiet (mężczyźni -1,7). Policzone na klipie kobiet dają u trójki 0 mm w ciele i 2,6-3,1 mm odstępu; Tetsu, Kaito i Genzo policzeni na klipie mężczyzn też wchodzą w skórę (4,2-5,7 mm). Miernik ubrania daje u trójki 0 mm, więc pod spodniami raczej tego nie widać; na obrazie tego nie sprawdzałem. Ruch jest przyjęty, więc poprawka pójdzie osobnym wpisem w rejestrze, a test pilnuje dzisiejszych wartości z dokładnością do 1 mm.

Droga na 1/60 s przy zmianie tempa (Seki i `cast`, sześć faz kroku):
| | main | ten PR |
|---|---|---|
| nadgarstek, najwięcej | 98 mm (Tomo) | 99 mm (Kiku), limit testu 150 |
| głowa, Seki | 28 mm | 28 mm |
| głowa, 21 mężczyzn | 44-64 mm | 55-75 mm |

''')
r('Dotyczy 21 z 36 zmierzonych postaci, o 3 do 29 mm (Genzo 46 na 75, Goro 51 na 74), w pierwszej klatce nagłego zatrzymania z chodu albo biegu.','Dotyczy 21 z 36 zmierzonych postaci, o 3 do 29 mm (Genzo 46 na 75, Goro 51 na 74), w pierwszej klatce nagłego zatrzymania z chodu albo biegu. To najgorszy przypadek: zależy od numeru postaci, z którego bierze się jej postój. Genzo, Goro i Kurosawa mają 69-76 mm przy numerach 1 i 9, a 23-27 mm przy 2, 4 i 6.')
r('Ruch był już przyjęty, więc go nie zmieniałem; granicę nowego testu (80 mm) ustawiłem według tego pomiaru, pierwotnie miała 52.','Ruch był już przyjęty, więc go nie zmieniałem; granicę nowego testu (80 mm) ustawiłem według tego pomiaru.')
r('Ubranie, które mimo ugięcia zostaje na drodze ręki (cały krok, 30 i 60 klatek na sekundę, najgorsza klatka):','Ubranie, które mimo ugięcia zostaje na drodze ręki (najgorsza klatka ze wszystkich pomiarów; całą obsadę mierzyłem w każdej klatce, Hanę, Sachiko, Kurosawę i Setsuko dodatkowo po 5 s w 30 i 60 klatkach na sekundę):')
r('bieg do 51 mm, sprint do 65 mm. To pojedyncze klatki: sprężyny wyrzucają rąbek przed dłoń. W sprincie 6 z 270 klatek ponad 45 mm.','bieg do 51 mm, sprint do 72 mm. To pojedyncze klatki: sprężyny wyrzucają rąbek przed dłoń. W sprincie ponad 45 mm było 6 z 270 klatek, a przy gęstszym czytaniu 3 ze 170. Test czyta 30 klatek na sekundę, tam jest do 65 mm.')
r('- Pozostali mężczyźni i Ume: 0. W biegu','- Pozostali mężczyźni, Ume i trójka z wady wyżej: 0. W biegu')
r('| gangster, dłoń | 3 / 0 / 0 mm | 81 / 63 / 46 mm | 10 / 5 / 1 mm |','| gangster, dłoń | 3 / 0 / 0 mm | 81 / 63 / 46 mm | 10-11 / 5-6 / do 1 mm |')
r('| Seki, dłoń | 0 / 0 / 0 mm | 58 / 55 / 27 mm | 1 / 0 / 0 mm |','| Seki, dłoń | 0 / 0 / 0 mm | 58 / 55 / 27 mm | 1-3 / 0 / 0 mm |')
r('różnica 0,00 mm).','różnica 0,00 mm). Zakresy w ostatniej kolumnie to dwa pomiary w innych fazach kroku.')
r('Powtórka po poprawce kurtki na obciążonej maszynie (load 8): 362-376 ms wobec 101-107 na main, klatki w rozrzucie, dane siatek bez zmian.','Powtórka po poprawce kurtki na obciążonej maszynie: 362-376 ms wobec 101-107 na main, dane siatek bez zmian.')
r('Z bliska oba przebiegi z uginaniem są wolniejsze, rozrzut w przebiegu to ok. 20%. Tych liczb','Z bliska oba przebiegi z uginaniem są wolniejsze. Tych liczb')
r('Odeszło 7 linii, zostały 1394. Usunięta jest tylko `distanceFrom` z `body-now.ts` (z importem), której nikt nie wołał także na main.','Zostaje prawie cały: siedem plików z tabeli ma 1394 linie wobec 1393 na main. Usunięta jest tylko `distanceFrom` z `body-now.ts` (z importem, 7 linii mniej), której nikt nie wołał także na main.')
r('`arm-clip.test.ts` (dłoń w ciele i w ubraniu, skok nadgarstka, droga głowy)','`arm-clip.test.ts` (dłoń w ciele w każdej klatce 1/60 s i w ubraniu, skok nadgarstka, droga głowy; od tej rundy także `ganger`, `fixer` i `ripperdoc`)')
r('- Mutacje `docs/mutacje/tulow-z-klipow.json`: 236 z 236 zgodnych z oczekiwaniem, w tym 8 opisanych jako równoważne, które mają przechodzić.','- Mutacje `docs/mutacje/tulow-z-klipow.json`: 241. Pełny przebieg 236 z 236 zgodnych z oczekiwaniem, w tym 8 opisanych jako równoważne, które mają przechodzić; pięć dopisanych w tej rundzie: @@MUT@@.')
r(' 33 są nowe: kurtka',' 33 doszły z kurtką: ona sama')
r('Trójkąty różnią się u tej czwórki i u jednego przechodnia.','Trójkąty różnią się u tej czwórki i u jednego przechodnia z `civilian.vrm`.')
r('Po nich doszły tylko testy w `upper-fit.test.ts` i `arm-load.test.ts` oraz ADR (typecheck, lint i code-health powtórzone, oba pliki zielone).','Po nich doszły tylko testy, lista mutacji i ADR: @@TESTY@@.')
r('; dopisany potem test odłożonej skrzynki zielony osobno (41 z 41 w `arm-load`).','. Zmienione potem pliki puszczone osobno (wiersz wyżej).')
r('Klatka zostawała obrócona o 31 stopni do końca upadku, a dłoń wchodziła w spodnie do 66 mm (na main 0). Wykrył to test całej postaci z generatora.','Klatka zostawała obrócona do końca upadku, a dłoń wchodziła w spodnie. Wykrył to test całej postaci z generatora (33 mm w klatce, na której stanął; próg 10).')
cut('- `fitUpper` liczy odstęp rąk, zanim','- Mankiet gangstera','- `fitUpper` liczy odstęp rąk, zanim postać dostanie chód swojej płci (`rig.masculine`): stąd wada trójki w „Pomiary rąk”. Zmiana kolejności obróciłaby też ręce pozostałych mężczyzn (Kaito o 1,7 stopnia w chodzie i 2,9 w biegu, bliżej ciała), więc nie jest poprawką sama w sobie.\n')
r('wchodzi w połę kurtki do 10 mm.','wchodzi w połę kurtki do 11 mm.')
cut('- Noga przez długą spódnicę: nie przybyło.','- Po zniknięciu krótkiej','- Noga przez długą spódnicę zostaje. Od tyłu w chodzie, biegu i sprincie jest jej u Ume, Kiku, Setsuko i Sachiko nie więcej niż dziś (np. Sachiko w chodzie 33 z 63 klatek do 1008 px, dziś 34 do 1016). Z boku w chodzie najgorsza klatka jest o 26 px większa u Ume (404, dziś 378) i u Setsuko (689, dziś 663); pojedynczych klatek nie powiększałem.\n')
r('(do 112 px). Dziś też tam są (do 115 px), częściowo na tle czarnej krótkiej spódnicy; plamka nie miga w kolejnych klatkach.','(do 112 px w chodzie). Dziś też tam są (do 115 px), częściowo na tle czarnej krótkiej spódnicy.')
r('(Sachiko, Kiku chód z boku, 5-6 klatek według autora)','(Sachiko i Kiku w chodzie z boku)')
r('\nSchemat zapisu, kontrakty','''
## Nieobjęte testem
Mutacje weryfikatora w tych miejscach przechodzą w czterech podanych plikach testów:
- waga udziału klipu przy odsuwaniu dłoni od ciała, gdy postać wchodzi w klip albo z niego wychodzi (`keepOffBody` w `upper-fit.ts`),
- przeniesienie wag z zapasem na krawędzi cięcia fartucha i kamizelki (`model-apron.ts`).

Warunek `hasBag` w `arms-free.ts` wygląda na zbędny: bez niego udział klipu przy torbie i tak wynosi 0. Został bez zmian. Pozostałe wskazane miejsca mają już testy: jeden plecak, wyzerowanie wgniecenia po zatrzymaniu, kości pleców po wyprostowaniu.

Schemat zapisu, kontrakty''')
open(p,'w').write(s)
