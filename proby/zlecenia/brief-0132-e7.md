# E7: Mori z generatora wchodzi do gry (ADR-0132)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/mori-gra, gałąź feat/adr0132-e7-mori-w-grze z origin/main PO scaleniu E6 (#2185). Praca CIĘŻKA.
Decyzje użytkownika 23.12: „Tak akceptuję z fryzurą A i tekstem”, „Na nowym ciele”: Mori wchodzi raz, w całości, z kwestią o module słuchowym. **Użytkownik ogląda „dziś | nowy” przed scaleniem.**

## Stan
Plik postaci: `packages/engine/test/whole-figure.glb` (19 349 trójkątów, 5 materiałów, 1,45 MiB). Dziś w grze Mori to `ganger.vrm`, wariant 101 (`packages/app/public/models/manifest.json`, wpisy `mori` i `ripperdoc`). ADR-0132: tabela etapów, sekcja testów „E7”, „Kości na wierzchołek” (koszt karty do zmierzenia). Kwestia: `docs/decyzje.md` wpis „23.12, głowa Moriego”; test `packages/narrative/test/mori-opening.test.ts`.

## Zakres
1. Model w `packages/app/public/models/`, wpisy w manifeście i `README.md`, `packages/ui/src/credits/credits.ts`, wersja KTX2 istniejącym koderem (`tools/mesh-tools/src/ktx2`), `NOT_BAKED`/`BAKED_TABLES`, jeśli powstaje tabela. Brak pliku daje dzisiejszego zastępcę bez błędu.
2. **Stopy na podłodze:** w klipach `terminal`, `talk`, `phone`, `sit` podeszwa jest do 3,7 cm pod podłogą (w klinice widać oba buty bez podeszew). Cel: najwyżej 5 mm w każdej klatce, dla Moriego i bez pogorszenia u innych. Poprawiasz biodra i nogi; **pozy rąk zostają co do bajtu** (każda zmiana rąk wymaga zgody użytkownika).
3. Kwestia PL i EN z decyzji, w i18n i we właściwym miejscu pierwszej rozmowy, z testem.
4. Miny w mowie: mrugnięcie i samogłoski działają w rozmowie, usta nie zostają otwarte po ostatnim słowie.
5. Fartuch na łańcuszkach blisko, sztywny daleko i na `low` (decyzja C). `lying-lift.generated.ts` i tabele per postać przeliczone generatorem dla nowego pliku.
6. Wszędzie, gdzie Mori występuje: klinika, przebudzenie na początku gry, ekran rozmowy, ikona w telefonie, skaner. Mori zabity i ogłuszony leży na ziemi.

## Kadry
Klinika z 0,6, 1,2, 3 i 10 m, rozmowa, przebudzenie, telefon 1833×616, `?look=full` i bez, `high` i `low`: „dziś | nowy”. Film do 15 s: rozmowa i dojście. Arkusz dla użytkownika S/0132-e7/ark-uz.png, film S/0132-e7/film-uz.mp4.

## Miary
Wywołania i siatki `models.spec` bez podnoszenia limitów, pamięć, bajty startu, czas wczytania postaci, przenikanie w klipach przy 30 i 60 kl./s.

## Kolizje
Zmiana `reka` (G-2193, dłoń leżącego) i `lezacy2` dotykają `renderer/clips`; `pamiec` ładowania i geometrii. Rejestru nie edytujesz.

## Z kontroli E6 (29.12)
Przed budową: `test_built.py` trwa ok. minuty i przez vitest z `SEKI_GLOWA` przekracza limit 20 s (rozbij albo podaj gotowy plik), a `Out.moved` w `whole.py` bez zabezpieczenia `on if len(on) else np.array([0])` nie ma testu (mina, która nic nie rusza). Osobny commit „test”.

## Stan 29.12, 11:30
E6 scalone (c935cb438). Czekają na scalenie #2186 (karp: `prop-views.ts`, `toon-material-factory.ts`) i #2187 (leżący: `clips/{knockdown-clips,takedown-clips,lay-frame}.ts`, `skin-under.ts`; od #2187 skóra nóg i bioder pod spodniami nie jest rysowana: sprawdź na nowym Morim). Scal main przed domknięciem.
