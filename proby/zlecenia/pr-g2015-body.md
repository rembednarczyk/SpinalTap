## Co było źle
Włosy modeli postaci są szersze niż skorupa hełmu, więc grzywka i czubek przez nią wychodziły. U Seki i `civilian.vrm` wystawało też czoło (4,5 i 1,8 mm). Kreska hełmu, szeroka na ok. 20 mm, malowała na czarno wszystko, co wystawało o mniej niż ona. Stąd czarne plamy.

## Zmiana
- Gdy hełm jest założony, włosy rysują osobne siatki przycięte do jego brzegu (`hair-under.ts`). Po zdjęciu hełmu, wymianie modelu i zniknięciu postaci siatki cięcia są zwalniane, a wracają te same włosy.
- Cięcie liczy się z pozy bazowej, więc nie zależy od tego, czy postać akurat biegnie, i zostaje przy zmianie broni.
- Hełm na modelu ma rozmiar 1,3 zamiast 1,25 i stoi 5 mm bliżej czoła. Skorupa mieści czaszkę każdego modelu gry.
- Kreska hełmu na modelu ma 6 mm, jak kreska modelu.

Wizjer, kamizelka, kurtka Hebi, czapka, chusta i kaptur wyglądają tak samo piksel w piksel (Seki, Sabu, Kiku, Kurosawa, 8 kątów).

## Koszt
Jedno założenie hełmu: ok. 15 ms (Seki, Kaito, długie włosy; pierwsze w sesji 20–47 ms), `ganger.vrm` 1,3 ms. Ponowne ustawienie wyglądu 0,5–0,7 ms. Pamięć: Seki 270 KB, Kaito 319 KB, długie włosy 528 KB na postać w hełmie. Mierzone w Node przy obciążonej maszynie.

## Sprawdzone
- `packages/engine/test/hair-under.test.ts` (9 testów) i `docs/mutacje/g2015.json`.
- Zrzuty przed i po: Seki, Kaito i `civilian.vrm` w staniu, biegu i kucaniu, 8 kątów.
- `e2e/w3-cover.spec.ts` zielony; jego migawka pokazuje strażnika w hełmie, więc jest odświeżona (0,24% pikseli).

## Zostaje
Strażnik z czapką z wariantu wyglądu ma pod hełmem nadal czapkę, a jej daszek wystaje (osobne zgłoszenie). Na wysokich postaciach hełm jest za duży i odstaje z tyłu głowy. Było tak przed zmianą, a przy rozmiarze 1,3 jest o 4% większy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
