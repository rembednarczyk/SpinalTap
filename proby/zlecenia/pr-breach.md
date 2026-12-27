Naprawia: G-1953, G-1962, G-1884

Breach Protocol da się rozegrać od początku do końca samym padem albo samą klawiaturą, a B i Escape rozłączają. Po polsku kilometry trasy, zryw, czas wszczepu i zegar Breach mają przecinek.

## G-1953: Breach na padzie i klawiaturze
Panel nie był w nawigacji pada (`data-pad-nav`) i nikt w nim nie słuchał Escape.
- Po otwarciu fokus staje na pierwszej dozwolonej komórce, po wyborze na najbliższej dozwolonej w nowej linii, po końcu gry na „Zakończ”. Jedno przypadkowe A nie kończy hakowania.
- B i Escape robią to samo co „Odłącz” (zdobyte demony zostają), a po końcu gry to samo co „Zakończ”.
- **Jedno naciśnięcie działa raz.** Pauza (`app/src/hotkeys.ts`) brała każdy Escape, więc gra pauzowałaby tym samym klawiszem, który zamknął panel. Teraz pomija Escape zabrany przez panel i Escape przytrzymany. `useBackKey` nie zamyka okna klawiszem trzymanym od wcześniej (dotyczy też arkuszy ekwipunku). Przytrzymany Enter albo spacja nie wybiera kolejnych komórek.
- Gdy nad panelem zacznie się rozmowa, klawisze są jej, a po niej fokus wraca do panelu.
- Czas, trudność, nagrody i „Auto” bez zmian. Role i nazwy dla czytnika ekranu bez zmian. ADR-0107: etap E4d zrobiony.

## G-1962: liczby po polsku
- Minimapa, zryw, wszczep i zegar Breach idą przez `formatNumber` zamiast `toFixed`.
- `formatNumber` trzyma gotowy `Intl.NumberFormat`: 20,3 µs na wywołanie przed, 0,75 µs po (pomiar w Node).
- Ceny w `trade.ts` i `loot-view.ts` naprawił już #2037; doszedł test w obu językach.
- Stan odzieży w sklepie i przy naprawie w pełnych procentach, jak w ekwipunku (dotąd np. „99.5%”). Znalazła to niezależna kontrola.
- Strażnik w `tools/i18n-scan`: `toFixed` i `toLocaleString` z językiem wpisanym na stałe nie trafiają wprost do JSX, `aria-label`, `title` ani `t()`. Liczby podanej przez zmienną albo funkcję ani surowego ułamka w `t()` strażnik nie widzi. SVG, style i panele pomiarowe są poza nim.

## G-1884: portfel w HUD
Błędu już nie było: zdjął go #2037 (commit b2a707629). Test portfela nosi numer glitcha i pada z dawną linią.

## Dowód
- `pnpm dowod`: testy obu napraw padają bez zmiany, przechodzą z nią. Cała gra samymi klawiszami aż do wysłania wyniku: `pad-breach.test.tsx`; jedno naciśnięcie w prawdziwej sesji z pauzą: `breach-keys-session.test.tsx`; liczby w obu językach: `number-locale.test.tsx`, `money-toasts-locale.test.ts`.
- Mutacje na GitHubie: 44 z 44 padają (`docs/mutacje/breach-pad-liczby.json` i progi automatyczne).
- `pnpm gates`: 0 z 7 padło. Pełne testy `packages/ui`: 530 z 530. Testy `packages/app` przy zmienionych plikach i `tools/i18n-scan`: 374 z 374.
- W `e2e/` żaden scenariusz nie czyta zmienionych liczb, więc bez zmian.
- Niezależna kontrola w Chromium na samym panelu: 336 gier padem i 24 klawiaturą w trzech rozmiarach okna i obu językach; fokus zawsze na czynnym przycisku, każda dozwolona komórka osiągalna, wynik ten sam co przy myszy i wysłany raz.
- Dwie mutacje stanu odzieży doszły po tej kontroli i są sprawdzone lokalnie.
- Niesprawdzone: pełna gra w przeglądarce, fizyczny pad i dotyk.

Schemat zapisu, złote hashe i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
