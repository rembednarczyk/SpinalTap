# Brief: ADR-0116 etap 3, przejęcie radiowozu z karą i zapis v55

Repo: /home/user/SpinalTap (pracujesz w swoim worktree; gałąź `feat/hover-etap3` od origin/main). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hover-etap3-raport.md, logi bramek w scratchpad/hover-etap3/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, zapis i migracje, i18n ADR-0056, testy ADR-0046, god objecty ADR-0031, topografia).
- `docs/adr/0116-hovercar-tessen-radiowoz.md` w całości, zwłaszcza §6 „Przejęcie radiowozu”, „Etapy” pkt 3, „Wykonanie (etap 1)”, „Wykonanie (etap 2)” i jego listę „Dla etapu 3”. Decyzje użytkownika: wszystkie dziewięć rekomendacji przyjęte (4.12), m.in. kara zawsze −5 z lokalizatorem 30 s (pyt. 4), tylko pusty radiowóz (pyt. 5).
- ADR-0097 (prowadzenie aut, wsiadanie, drzwi nożycowe, zbliżenia na wygląd), ADR-0029 (heat, świadkowie, `theft`), ADR-0091 (Tessen jako policja).
- Kod etapów 1 i 2 w main: `hover.ts` (sim), `TESSEN_HOVER`, `vehicle-hover-fx.ts`, `hover-audio.ts`, `HoverHum`, `VehicleHud`.

## Zakres (jeden PR; zapis zmienia się tylko tu, więc bez innych zmian sim)
1. Jeden pusty radiowóz w stałym miejscu przed biurem Tessenu na Nabrzeżu (miejsce zgodne z topografią: jezdnia albo zatoka postojowa, nie chodnik; uzasadnij w raporcie, przegląd `topography-curator` zleca orkiestrator).
2. Przejęcie wg §6: pusty, < 6 m/s, zasięg 2,4 m; podpowiedź `prompt.car.takePolice` w `i18n/{en,pl}` („Take the patrol car” / „Przejmij radiowóz”); klipy wsiadania aut, drzwi kierowcy w górę.
3. Kara: −5 u Tessen przy przejęciu; świadkowie zgłaszają `theft` zwykłą drogą; gdy patrzy załoga (na tym etapie jej nie ma, ale zostaw regułę z testem na sztucznym świadku Tessen, jeśli to tanie) heat 2; lokalizator 30 s daje Tessenowi kontakt z pozycją radiowozu (`heatContact`).
4. Prowadzenie: te same wejścia co auto (klawiatura, pad, dotyk), klakson jako syrena (na tym etapie tylko dźwięk i zjazd ruchu na bok, jeśli `aside` daje się użyć bez zmian w ruchu; inaczej odłóż z opisem), HUD przez prezenter `VehicleHud`: prędkość, „H” zamiast biegu, pasek ciągu zamiast obrotomierza, bez nowej intencji w UI.
5. Długi z etapu 2 (lista „Dla etapu 3” i uwagi weryfikatorów #1373): `DRIVER_HIPS` dla radiowozu z `extras.seat` (biodra 1,01 m), `restOf` pustego radiowozu (0,37 m pod podłogą), `hover-audio` liczy ugięcie pustego od zawisu jałowego, `driveCar` bez `car.hover` nie może po cichu liczyć kołami (wczytanie v55 tworzy stan zawisu), co gra `EngineSound` w radiowozie gracza. Mocny ręczny przy 6–10 m/s i skok siły postojowej przy hamulcu > 0,5 na klawiaturze: sprawdź i popraw, jeśli dotyczy prowadzenia gracza.
6. Zapis v55: radiowóz w `cars` jak każde auto gracza, ze stanem zawisu. Podbij `SAVE_SCHEMA_VERSION` (dziś 54), migracja w `packages/persistence/src/migrations.ts` z testem.
7. Kurz, bryzgi i plama cienia pod gondolami (odłożone z etapu 2): tylko jeśli zmieścisz się w budżetach `phone-low` i P-2 z pomiarem; inaczej zostaw w długu z liczbami.

Poza zakresem: patrol, wezwania, pościg, załoga (etapy 4–6), cywilny hovercar.

## Wzorzec
Opisz w ADR-0116 nową sekcję „Wykonanie (etap 3)”: wzorzec State dla trybu prowadzenia (koła albo zawis) zamiast warunków rozsianych po kodzie, Type Object dla wariantu pojazdu (jak etap 2), migracja zapisu jako łańcuch wersji (Memento z wersjonowaniem). Napisz, czym się różnimy i dlaczego.

## Testy (ADR-0046, bez przeglądarki)
- Test sesji (packages/app/test, fałszywy RenderPort): podejście, podpowiedź, przejęcie, kara −5, lokalizator przez 30 s i potem koniec, jazda kawałek (prędkość rośnie, HUD z „H”), zapis w trakcie jazdy i wczytanie daje ten sam stan (bajt w bajt dalszy przebieg).
- Test migracji v54 → v55.
- Testy sim dla każdego długu z pkt 5, który poprawiasz: pada bez poprawki.
- Złoty hash podłogi testowej: jeśli się zmieni, opisz regułę w commicie i zaktualizuj ręcznie (`vitest -u`); jeśli się nie powinien zmienić, a się zmienia, to błąd.
- Skan glitchy: nowe miejsce tylko świadomie (`GLITCH_BASELINE=accept`) z uzasadnieniem. Skan i18n: baza tylko spada.
- Testy z progiem: mediana trzech ziaren.

## Bramki przed oddaniem
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, potem pełne testy pakietów, których dotykasz (sim, persistence, app, ui, engine), `pnpm hashes:check`, `tools/code-health`, `tools/i18n-scan`, `pnpm build`. Jeśli dotykasz wyglądu: migawka NPR według CLAUDE.md i obejrzana. Ciężkie komendy przez /home/user/bin/seki-heavy. Vitest z katalogu repo (kafle mapy).

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
```
Bez identyfikatora modelu w treści. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Plik w `changelog.d/` (gracz może przejąć radiowóz Tessenu na Nabrzeżu).

## Raport (po polsku, wprost, bez myślników em)
Gałąź i SHA, commity, co zrobione, wybór miejsca radiowozu z uzasadnieniem, dowody testów (pada bez / przechodzi z), bramki z logami, budżety, czego nie sprawdzono (przeglądarka, telefon, słuch), ryzyka, znaleziska poboczne w formacie `rej.py g-new`.
