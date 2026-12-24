## Policja ADR-0116 etap 5b2: załoga wsiada i wysiada klipami, drzwi pasażera radiowozu

**Co się zmienia:**
- **sim:** strażnicy wysiadają (`dismount`) i wsiadają (`remount`) tymi samymi klipami co graczka (`CarActState` w `PoliceUnit.acts`). Kierowca używa lewych drzwi, drugi strażnik prawych. Prawe drzwi to `CarState.doorR`. Funkcje drzwi i obejścia auta (`seatInWorld`, `exitSpot`, `doorSpot`, `doorFacing`, `stepApproach`, `stepDoor`, `wayRound`) są wspólne dla graczki i załogi, z parametrem `right`.
- **core (kontrakt):** opcjonalne pola `Transform.doorRight` i `CarPose.side: "right"`. Opis w ADR-0116 „Wykonanie (5b2)”.
- **Zapis v60:** zapisuje akty załogi. Migracja 59→60 zmienia tylko wersję. Walidator i testy persistence są dopisane.
- **engine:** przy prawych drzwiach klip jest lustrzany (`mirrorFrame`). Drzwi pasażera to `solidDoor` i `poseDoor`. W modelu `veh-tessen-hi` wycięte są drzwi pasażera.
- **Złoty hash** `determinism` 1d4e735c → e8bf4678 oraz dwa skróty `reinforcement-sidestep`, za zgodą użytkownika 13.12 (wpis w `docs/decyzje.md`). Przyczyna to sam numer wersji zapisu.

**Wyniki:**
- Strażnik staje w medianie 0,99–1,08 m od miejsca. W 5b było to do 3,9 m.
- Zapis w trzech fazach aktu daje stan równy grze ciągłej co do bitu (120 i 600 kroków).
- Dowód: testy padają bez zmiany i przechodzą z nią.
- Mutacje 14/14. Bramki zielone.

**Znane ograniczenia:**
- Drzwi pasażera nie mają boczka od środka.
- Strażnik, który zostanie sam, wsiada drzwiami kierowcy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
