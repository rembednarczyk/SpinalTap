Zbliżenia `-hi` aut do przejęcia (Porsche 930, Datsun 240K) z budżetem do ok. 12 tys. trójkątów i skórą 2048, zgodnie z decyzją użytkownika z 4.12 w `docs/decyzje.md`. Do tego poprawki z weryfikacji #1352.

## Zmiany
- b8bac96e: zbliżenia do 12 tys. trójkątów i skóra 2048. Bajty wersji blisko, telefon i daleko są takie jak na main.
- b573c5de: poduszka fotela Porsche na sedanie. Usunięty klucz `? closeup sedan:veh-porsche-hi` z bazy skanu. Test pada na wypieku sprzed poprawki (0,26 m).
- 614044a9: osobne progi wysokości wersji telefonicznej dla każdego wyglądu (Porsche znów 1,1 m).
- 5e468066: dach wersji telefonicznej Datsuna 1,284 → 1,362 m (345 → 347 trójkątów).
- 1418873f: dopisek do ADR-0058 o wzorcach i poprawione zdanie „jak u Porsche”. Wzorce:
  - LOD z budżetem trójkątów na poziom (Luebke 2002);
  - meshoptimizer `simplifyWithAttributes` / QEM (Garland i Heckbert 1997);
  - atlas tekstur z mipmapami.
- ca1938f6: słupek A i parapet widziane z fotela, bez oderwanych pasków i bez lakieru od środka.
  - Nowa sonda `pillarSlivers` w `vehicle-look-models.test.ts` pada na plikach b8bac96e (8 i 3 znaleziska).
  - Trafienia lakieru od środka: 158 → 0 i 159 → 0.

## Pomiary (main → PR)
| | Porsche-hi | Datsun-hi |
|---|---|---|
| trójkąty | 2956 → 11 706 | 2898 → 11 759 |
| plik | 804 KB → 2,48 MB | 172 → 552 KB |

- Limity rozmiaru w teście: 2600 i 580 KiB (+7,7%), najwyżej 12 000 trójkątów. Podniesienie dopuszcza decyzja użytkownika z 4.12.
- Pamięć GPU: najwyżej ok. 68 MB, przy skórze z mipmapami 28 MB na wczytany wygląd. Telefon nie ma puli zbliżeń.
- Wywołania rysowania i aktywne siatki bez zmian: reference 202/90, phone-low 210/141, phone-w3-hala 69/44, P-2 212/79. Trójkąty w P-2: 7,32 → 7,70 mln.
- Real-ESRGAN nie ma w repo. Tekstury źródła są większe od 2048 albo ich nie ma, więc niczego nie przeskalowano w górę.

## Bramki
- Zielone: typecheck, lint, depcheck, `test:related`, testy engine i app oraz test determinizmu, build.
- Skan glitchy: bez nowych kluczy, jeden ubył.
- `hashes:check` zgodny, złoty hash bez zmian.
- Wypiek deterministyczny.
- Migawka NPR zgodna, `e2e/vehicle-shots.spec.ts` przechodzi.

## Poza zakresem
- Szerokość Datsuna: własna bryła 1,63 m (decyzja #1356), osobny PR.
- Akcenty Porsche (decyzja #1357), osobny PR.
- Czarna łata osłony przed tylnym kołem Porsche: normalne po upraszczaniu, wygląda tak samo jak przed zmianą. Zgłaszam osobno.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
