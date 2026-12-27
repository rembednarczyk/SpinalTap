# ADR-0132 E4: całe ciało Moriego z generatora (ciało, dłonie, buty, szkielet, eksport)
Zasady: S/brief-rules.md („Tryb pracy od 26.12” ma pierwszeństwo). S=/tmp/claude-0/s/999399459739/scratchpad. ADR: docs/adr/0132-generator-postaci-z-szesciu-widokow.md, wiersz E4, „Wartości”, „Test przyjęcia” (E4), „Przypadki brzegowe”, „Reguła stopu”. Umiejętność generator-postaci, README w tools/blender/characters i tools/blender/garments, dziennik chars/mori/dziennik.md. Czytaj z worktree, nie z pamięci.
Worktree /home/user/SpinalTap/.claude/worktrees/mori-cialo, gałąź feat/adr0132-e4-cialo z origin/main.

## Stan
- W main są: głowa Moriego (`head.py`, E3b, na ciele dawcy), ciało z karty liczb (`bodybuild.py`, E3c), koszula, spodnie i fartuch z elementów z łańcuszkami (`garmentbuild.py`, E3e i E3f). Mori nie jest jeszcze w manifeście gry; wejdzie raz, cały, w E7.
- Budowa dziś: `head.py --out glowa.vrm --hair A`, potem `garmentbuild.py --card chars/mori/karta.json --ubrania koszula,spodnie,fartuch --out mori.vrm --baza glowa.vrm --plachta lancuszki-rzad`. To jest kolumna „przed”.
- Decyzje użytkownika, których nie zmieniasz: fryzura A; kolory koszuli i spodni z biblioteki (#4c686c, #62807f, spodnie #4b546d); fartuch na łańcuszkach (dwa boki i rząd punktów); do pięciu materiałów docelowo (8 przyjęte do E6). Mori jest dorosłym lekarzem po pięćdziesiątce, ma czytać się jako lekarz ulicznej kliniki.

## Cel
Jedna spójna postać z generatora zamiast głowy na ciele dawcy. Nic z ubrania i ciała dawcy nie zostaje widoczne.
1. **Ciało i szyja:** skóra z siatki szablonu, którego używa E3c, szyja docięta do głowy z E3b i zszyta (te same punkty, normalne i wagi po obu stronach). Pod ubraniem usunięta skóra, której nie widać, z zapasem na ruch.
2. **Dłonie** z szablonu z wagami, w proporcji do ciała z karty, z palcami lekko zgiętymi w spoczynku (uwaga użytkownika: stałe wyprostowane palce wyglądają źle; sprawdź, co z tego robi gra, a co plik).
3. **Buty** jako ubranie z elementów: podeszwa, przyszwa, cholewka, język lub gumka. Podeszwa na podłodze, do 2 cm w klipach. Nowe elementy i karta w tools/blender/garments.
4. **Szkielet i eksport:** kości `J_Bip_*` i dłoni odnajdywane przez grę, najwyżej 4 wagi o sumie 1, plik VRM z dwóch procesów o tych samych bajtach.
5. **Wady odłożone do E4:** kołnierz i długa szyja, jasne smugi światła na gardle, obrys okularów; łaty kieszeni i biodra w siadzie; skóra przed koszulą w łokciu przy kucaniu.

Liczby z ADR-u: ciało z ubraniem do 9500 trójkątów (dziś z fartuchem 9480, więc buty wymagają oszczędności pod ubraniem), dłonie do 2126, cała postać do 20 000. Jeśli limit nie wystarcza, podaj podział i propozycję, nie podnoś go po cichu.

## Co oddajesz w etapie OBRAZ
Zamiast dist: K/mori-przed.vrm i K/mori-po.vrm (K to katalog z zadania) z sumami sha256 w pliku. Arkusz K/ark{N}.png z prawdziwego renderera gry (`pnpm podglad:postac`, przez seki-heavy): przód, tył, bok i ukos w staniu; zbliżenia szyi z karkiem, dłoni i butów; chód, bieg, siad, kucanie. Kolumny „przed” i „po”. Do tego krótki film K/film{N}.mp4 (`tools/character-preview/src/film.ts`): chód i bieg z przodu, z boku i z tyłu, ok. 20 s.
Wzór: `chars/mori/views.svg` i karta, a jako poziom wykonania arkusz „pełnej mocy” postaci w S/gen22 i przyjęte arkusze z E3e i E3f.

## Warunki kodu (etap DOMKNIĘCIE)
- Test silnika w packages/engine/test, który działa w CI bez Blendera na małym pliku z repo: kości i dłonie znalezione, najwyżej 4 wagi o sumie 1, trójkąty w limicie, przenikanie do 1 cm w klipach stania, chodu, biegu, prostego i upadku. Nowy test najwyżej 50 % limitu 20 s w CI, które jest 3,5-5 razy wolniejsze. Do pomiarów rąk użyj `packages/engine/test/{arm-scene,arm-clearance}.ts`.
- Test Pythona dla szwu szyi, wag, butów i powtarzalności bajtów (uruchamiany ręcznie; G-2111). Każdy `tools/*.py` z `__main__` ma selftest albo powód w NO_SELF_TEST.
- Istniejące testy głowy, kołnierza, ciał i ubrań bez poluzowanych progów. Osiem ciał z E3c dalej się buduje, te same bajty, gdy nie dotyczy ich zmiana.
- Nic nie wchodzi do manifestu gry. Plik do repo tylko wtedy, gdy test go potrzebuje; podaj rozmiar i licencje źródeł (README modeli).
- Aktualizacja umiejętności generator-postaci i README.

## Zakazy
Tylko dorosłe ciała; dzieci bez zmian. Zwykłe kryjące ubranie, zwykłe pozy i kadry. Bez broni w jakiejkolwiek części. Bez plików Mixamo w repo. Bez wysyłania obrazów na zewnątrz.

## Kolizje
Gałąź plaszcz (czeka na decyzję) zmienia `tools/blender/garments/{chains,garmentbuild,layers,tailor}.py`, `sheet-*.ts`, `poses.run.ts`, `film.ts` i `film-shots.ts`: tam zmieniaj jak najmniej i wymień te miejsca w raporcie. Próba tułowia (tulow) zmienia `character-models.ts`, `model-rig.ts`; nogi: `clips/*`; modele: `character-models.ts`. Tych plików nie ruszasz.

## Dopisek 27.12 ok. 22:50 (ma pierwszeństwo przed starszym tekstem)
- Worktree jest odświeżony do main 0b477c921. Płaszcz (E3f) jest już w main (#2130), więc zdanie o czekającej gałęzi plaszcz jest nieaktualne: `chains,garmentbuild,layers,tailor.py`, `sheet-*.ts`, `poses.run.ts`, `film.ts` wolno zmieniać, z zachowaniem testów płaszcza i fartucha. Nogi też są w main (#2136).
- Gotowe pliki do porównań: S/kopia-wt/proby/gen22/mori/{mori-nowy,mori-glowa}.vrm (kopia, tylko do odczytu). Kolumnę „przed” buduje S/0132-e4/buduj-przed.sh (przeczytaj i sprawdź ścieżki przed użyciem).
- Obrazy do oceny poziomu: S/pokaz-mod/mori/glowa.png (głowa w rendererze gry) i S/kopia-wt/proby/arkusze/mori-odtworzenie-ark-seki-mori.jpg. Część starszych arkuszy z S/gen22 przepadła; nie szukaj ich.
- Trwa gałąź feat/tulow-z-klipow (tułów z klipów, ubranie ustępuje dłoni) w worktree tulow; niedługo wejdzie do main i zmienia ruch wszystkich postaci. Nie ruszaj `character-models.ts`, `model-rig.ts`, `clips/*`, `renderer/{cloth-room,cloth-under,skin-under,spine-bend,upper-fit,upper-rig,skirt-cloth,body-trial}.ts`, `npr/cloth-dent.ts`. Jeśli wejdzie w trakcie Twojej pracy, scal main między rundami i obejrzyj postać z nowym ruchem.
- Implant ucha z przewodem do dwóch portów na szyi zostaje: szew szyi nie może ich przeciąć ani odsunąć od skóry.
- Bez zmian w plikach gry na produkcji: packages/app/public/models/mori.vrm zostaje do E7.
