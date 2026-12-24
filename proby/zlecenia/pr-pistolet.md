Decyzja użytkownika 5.12: gra zaczyna się bez broni, pierwszy pistolet daje Kaito przy pierwszym zleceniu, a pierwsze zlecenie płaci mniej o jego koszt i pokazuje to w podsumowaniu.

- **Start bez broni:** `starterKit()` to kurtka, spodnie i apteczka. Bez broni dobycie, spust i przeładowanie nic nie robią; HUD pokazuje „unarmed” zamiast „0/0”; widok z oczu i z ramienia bez pistoletu w pustej dłoni.
- **Pistolet od Kaito:** nowy rodzaj nagrody kroku `weapon` (ADR-0108, dopisek): krok `find_fixer` (rozmowa `fixer.first_meeting`) daje Unity-9 z 12 nabojami w magazynku i 48 w sakwie, do kabury, z flagą `kaito_pistol`. Podpowiedź walki dopiero po otrzymaniu broni.
- **Dialog (en, pl):** Kaito kładzie pistolet zawinięty w barową ścierkę; dwa wybory („Biorę.” / „Do długu? Serio?”), oba prowadzą do `met_fixer`. Opis Unity-9 ogólny (wypada też z Hebi).
- **Wypłata m0:** stawka 500 (z premią reputacji zwykle 525) minus 300 za pistolet = 225 €$. Nowe zdarzenie `QuestDebrief` i karta podsumowania z wierszem potrącenia; Kaito: „Minus pistolet. Mówiłem, że liczę.”
- **Stare zapisy:** gracz z Unity-9 ze startu dostaje u Kaito tylko 48 nabojów, bez drugiego pistoletu, flagi i potrącenia. `SAVE_SCHEMA_VERSION` bez zmian (v55 zostaje dla ADR-0116).
- **Testy** zakładające broń od startu dostają ją jawnie (`arm`/`armedSim`, `giveKaitoPistol`/`withKaitoPistol`, `armedKit`); żaden nie jest wyłączony ani osłabiony.

**Złoty hash podłogi:** c1cf8709 → c5a73c8e. Reguła: nagroda kroku `find_fixer`; skrypt podłogi ustawia `met_fixer`, a podłoga ma już pistolet, więc dostaje tylko naboje (9 mm 120 → 168). Z `definitions.ts` z main wraca stary hash. Dwa przebiegi Lublina równe, `hashes:check` zgodny.

**Bramki lokalnie:** typecheck, lint, depcheck, build zielone; sim 2799/2799, app, core, narracja, UI, persistence, engine, code-health i skan i18n 5039/5039; każdy nowy test pada na plikach z main.

**Nie sprawdzono lokalnie:** e2e fpp-hands przekracza limit przy wymianie broni (tak samo z silnikiem z main, wolny SwiftShader na tej maszynie), smoke-play i touch nie uruchamiane; pełne e2e w CI. Migawka NPR w tolerancji, Seki bez pistoletu w kadrze; nie przepisana.

**Znane, poza tym PR:** Hebi poza trasą (kurier i ochroniarz m0 na podwórku za myjnią, obserwator przy Alchemii) mogą zaatakować nieuzbrojoną Seki, jeśli sama do nich podejdzie przed rozmową z Kaito; trasa z kliniki do Neon Koi ich nie mija. Do rejestru i decyzji użytkownika. G-1118 (kabura po wczytaniu), G-1119 (poza pasażerów metra) w rejestrze.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
