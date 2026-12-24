## Co

ADR-0119 E3 część 2: łup zabitego wroga zostaje w jego ciele.

- Pojemnik `loot:<klucz>` z polem `LootContainer.body`. Nie wygasa i nie liczy się do limitu 12. Idzie za niesionym ciałem.
- Gdy ciało zniknie (reguła E2, uśpienie chunka), łup zostaje torbą na 300 s.
- Gracz przeszukuje zwłoki klawiszem. Ekran łupu ma przycisk „Podnieś ciało”.
- Ogłuszony wróg nadal zostawia torbę.
- Schowanie nieprzeszukanego ciała w kryjówce: łup wypada jako torba przy kryjówce (decyzja użytkownika 13.12).
- Tytuł ekranu łupu ciała jest neutralny („Kieszenie” / „Pockets”), także u strażnika Tessenu.
- Poprawki:
  - broń nie zamyka podpowiedzi łupu;
  - wróg ogłuszony, a potem zabity nie zostawia broni jako samego obrazu.
- Zapis v62 z migracją z v61.

## Złoty hash

Złoty hash 65883eba → b66202aa. Sidestep b132aaa1 i 25f6ce0f. Zatwierdzone przez użytkownika 13.12.

Hash zmieniają tylko reguła w `death-system` i numer wersji zapisu. Strumienie losowe się nie przesuwają.

## Sprawdzone

- Weryfikator vE3c2: PRZYJĘTE.
  - Dowód: z HEAD 40/40, z plikami bazy pada wszystkich 5 plików testów.
  - Sondy G-918 przechodzą: nic nie przepada.
  - Łup się nie dubluje, pamięć nie puchnie.
- `pnpm gates`: zielone. Testy hasha: 12/12.

## Czego nie sprawdzono

- Ekranu łupu na telefonie.
