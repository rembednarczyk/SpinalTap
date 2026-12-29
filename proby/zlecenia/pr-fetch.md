Część G-2267. Tylko testy, bez zmian w grze.

Na CI testowy `fetch` zostaje w procesie po niektórych plikach (`backpack-fit`, `shadow-figure-reach`, `lying-jump` w biegu #2201), choć `free-engines.ts` zdejmuje go po każdym. To samo sprzątanie zwalnia silniki Babylona, więc warto wiedzieć, czy tam w ogóle działa.

Plik przygotowujący wypisuje teraz w dzienniku, czy plik testów zaczął z cudzą podmianą, czy jego własne sprzątanie jej nie zdjęło. Gdy wszystko działa, milczy.

**Sprawdzone:** oba komunikaty na dwóch próbnych plikach; 205 testów w czterech plikach z podmianą bez komunikatu; cały fragment 4/8 z poleceniem CI (264 pliki) lokalnie bez ani jednej pozostałej podmiany.

**Nie wiadomo:** dlaczego na CI jest inaczej. Odpowie dziennik następnych biegów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
