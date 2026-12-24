# G-2023: złote i felczer zamiast „eddies”, €$ i „ripperdoc”
Decyzja użytkownika (22.12): „Waluta to złote, lekarz to felczer”. Zasady ogólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree: /home/user/SpinalTap/.claude/worktrees/g2023-zlote, gałąź fix/g2023-zlote (wyrasta z fix/g2022-nazwy, PR #2033). Bez pusha i bez zmian rejestru. Stopka commitów: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt.

## Co ma widzieć gracz
- **Kwota:** zawsze liczba, potem „zł”: „1 240 zł”, „+24 zł”, „−300 zł”; także w portfelu, gdzie dziś znak stoi przed liczbą. Po angielsku też „zł”: „1,240 zł”. Między liczbą a „zł” twarda spacja, żeby się nie łamało. Ikona powiadomienia o pieniądzach: „zł”.
- **Jedna funkcja** na kwotę w packages/ui/src/i18n (np. `money(locale, n)`), użyta wszędzie zamiast dzisiejszych powtórzeń `€$` w ui i app. Zwróć uwagę na hud.tsx:194, które formatuje zawsze po polsku; napraw tylko, jeśli to błąd, i napisz o tym.
- **Słowa po polsku:** złoty, złote, złotych (odmiana); „kasa” i „pieniądze” wolno, gdy brzmią naturalniej. **Po angielsku:** zloty, zlotys.
- **{contract_reward} w ink:** forma ma być poprawna dla każdej możliwej kwoty. Sprawdź w kodzie, jakie mogą być; jeśli nie zawsze kończą się na 0 albo 5, zmień zdanie tak, żeby odmiana nie zależała od liczby.
- **Lekarz od wszczepów:** felczer, po angielsku sawbones. Doktor Mori pozostaje doktorem z kliniką; „felczer” to uliczni majstrzy oraz zaczepka Kaito o Morim w m0. Obejrzyj też radio (Neon Express) i sprzedawców w obu językach.
- **Kredyty** zostają wyłącznie jako pieniądz korporacji (kredyty Tessen, tokeny Kagami), którym handlują kantory, oraz pożyczka „Kagami Kredyt”. Wszystko inne, za co gracz płaci albo co dostaje, jest w złotych: prompt.tip („Wrzuć kredyty”), herbaciarnia w sellers.ink:281, fixer w sellers.ink:675.
- **Kantor** (sellers.ink:628–675, pl i en) mówi dziś „Złotówki tylko na pamiątkę”. Napisz te kwestie od nowa: złote są pieniądzem miasta, kantor wymienia na nie kredyty korporacji, tokeny i złoto. Zachowaj liczbę kwestii, wybory, tagi i ton: krótkie, suche zdania z dowcipem, żadnego patosu.

## Bez zmian
Ceny i kwoty, klucze i-18n, identyfikatory w kodzie (`eddies`, `ripperdoc`), typy zdarzeń, zapisy, złoty hash, „quickhack”, „netrunner”. Komentarze w kodzie z €$ zmień na zł tylko w plikach, które i tak ruszasz.

## Kolejność
1. Strażnik: rozszerz tools/i18n-scan/test/foreign-names.test.ts o słowa, które widzi gracz: €$ w całym packages/*/src, a „eddies” i „ripperdoc” w wartościach katalogów i w tekście ink (nie w kluczach, zmiennych ani parametrach {eddies}). Zobacz, że pada na dzisiejszych tekstach, zanim zmienisz teksty.
2. Teksty i funkcja, potem testy istniejące (oczekiwane napisy zmieniasz tylko z €$ na nową postać; asercji nie osłabiasz). Testy, które dziś szukają €$ w tools/i18n-scan, pilnują reguły skanera: skaner ma traktować „zł” tak samo jak znak waluty, jeśli tego wymaga.
3. E2e: smoke, touch-layout i ui-scale mają te słowa; popraw oczekiwania, lokalnie uruchom najwyżej jeden spec.
4. Obraz: zrzuty HUD z portfelem, sklepu Oyajiego albo kliniki, kiosku metra i karty podsumowania kontraktu, po polsku i po angielsku, na komputerze i na telefonie 844×390; jeden arkusz /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g2023/ark.png. Sprawdź, czy „zł” mieści się tam, gdzie był €$, i czy wielkie litery z CSS nie robią „ZŁ”. Obejrzyj arkusz sam.
5. Dokumenty: grep po docs/pomieszczenia, docs/ekwipunek-i-uzbrojenie.md i docs/seki-senshi-plan.md; zmień nazwę waluty w opisach obowiązujących, archiwum zostaw.
6. Wpis: `pnpm changelog:nowy` (typ fix). Treść PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2023.md, na końcu dwie linie stopki PR z brief-rules albo z /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2022.md.

## Kolizje
Trwają próby w worktree pelna-moc i palce (engine) oraz G-2015 (engine). Nie dotykaj packages/engine. Maszyna jest obciążona: VITEST_MAX_WORKERS=2, najwyżej jeden pełny typecheck naraz (najpierw sprawdź `pgrep -fa tsc`), `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates` w tle. Nie kończ, dopóki każda bramka nie da wyniku. Zatrzymujesz tylko własne procesy, po PID.
