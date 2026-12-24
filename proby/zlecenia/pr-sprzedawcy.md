## Sprzedawcy zaczynają od rozmowy, sklep jest jedną z linii dialogu

Prośba użytkownika 13.12: rozmowa z Mori zawsze zaczyna od dialogu, sklep jako linia, dla wszystkich sprzedawców.

**Przyczyna:** `app/src/presenters/world.ts` przy `InteractionStarted` kind „shop” od razu otwierał panel sklepu, a rozmowa była dostępna tylko przyciskiem w panelu. Ladę mają Mori (klinika), Oyaji i Fumiko (yatai).

**Zmiana:**
- **Ink:** funkcja `open_shop(shop)`.
  - Mori w zwykłych gałęziach (pobudka, small talk, po akcie, trop Rena) kończy liniami „Pokaż, co masz na półkach.” i „Muszę iść.”.
  - Oyaji ma linię „Pokaż towar.”, Fumiko „Poproszę miskę.”.
  - Fumiko przy wrogiej ulicy odmawia, ale ma „To tylko na wynos.” (handel jak w ADR-0070).
- **Narracja:** `DialogueView.shop?: ShopId`, bez komendy dla symulacji.
- **app:**
  - `DialogueController` zamyka rozmowę i otwiera panel sklepu.
  - Przycisk „Porozmawiaj” w sklepie wraca do rozmowy.
  - Usunięty hak `onShop`.
- ADR-0101: dopisek 13.12. Wpis w changelogu. Zapis i złoty hash bez zmian.

**Testy:**
- `pnpm dowod`: testy padają bez zmiany i przechodzą z nią.
- Mutacje 6/6. Narracja 822/822. Bramki zielone.
- Spec e2e smoke dostał przejście kliniki od rozmowy z Mori. Lokalnie spec pada już przy starcie gry, na main tak samo (limit 90 s pod SwiftShader), więc wynik da CI.

**Ryzyko:** karta zlecenia (G-1116) blokuje teraz także drogę do sklepu, bo sklep otwiera się z rozmowy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
