Na ścianie kliniki jest mural jej patronki, „Bronki od szwów”: kobieta z soczewką zamiast oka mechaniczną ręką zszywa świecącą nicią pęknięcie tynku. Pod gzymsem świeci na nią reflektorek. Porcja P4 z ADR-0143.

**Tylko pod `?look=full,elewacje`.** Bez parametru i pod samym `?look=full` ściana kliniki z 10 m jest co do piksela jak przedtem.

**Co jeszcze się zmienia pod `elewacje`**
- Haki sześciu kabli lampionów są niżej albo obok postaci. Z 10 m, z chodnika i z 40 m nic nie przecina twarzy, soczewki ani protezy. Z 15 m od wschodu goły kabel przechodzi przez szyję i dłoń.
- Korona kliniki świeci słabiej, żeby światło na ścianie zmieściło się w 2%.
- Migawka `nadbudowy-2077.png` jest nowa (z CI, obejrzana): lampiony nad Neon Koi wiszą gdzie indziej. Inny tynk na fasadach po lewej to #2169.

**Koszt**
| | main | teraz | limit |
|---|---|---|---|
| wierzchołki 14 frontów | 35 617 | 35 911 | 36 000 |
| trójkąty 14 frontów | 17 517 | 17 731 | 18 000 |
| trójkąty na telefonie | 2493 | 2497 | 2500 |
| światło na ścianie kliniki | 1,75% | 1,82% | 2% |

#2173 liczy się do tych samych limitów i zmienia Neon Koi: po scaleniu jednego PR-a puścić na drugim `facade2077.test.ts` i tę migawkę.

**Dowód:** `wall-mural`, `mural-texture`, `facade2077-mural`, `facade2077-crown`. Mutacje: poza równoważnymi zostały dwie bez testu (słabszy żar korony mógłby trafić też na sąsiedni dom w67499283, 3 do 5 cm wysokości) i jedna bez wyniku (`mural.ts:24`, limit 900 s).

**Nie sprawdzono:** telefonu i karty graficznej. Generator obrazu nie ma własnego testu; uruchomiony ręcznie przy kontroli dał te same bajty obu obrazów i pliku linii.
