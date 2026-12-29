Na ścianie kliniki jest mural jej patronki, „Bronki od szwów”: kobieta z soczewką zamiast oka mechaniczną ręką zszywa świecącą nicią pęknięcie tynku. Pod gzymsem świeci na nią reflektorek. Porcja P4 z ADR-0143.

**Tylko pod `?look=full,elewacje`.** Bez parametru i pod samym `?look=full` ściana kliniki z 10 m jest co do piksela jak przedtem.

**Co jeszcze się zmienia pod `elewacje`**
- Haki sześciu kabli lampionów są niżej albo obok postaci. Z 10 m, z chodnika i z 40 m nic nie przecina twarzy, soczewki ani protezy. Z 15 m od wschodu goły kabel przechodzi przez szyję i dłoń.
- Korona kliniki świeci słabiej, żeby światło na ścianie zmieściło się w 2%.
- Migawka `nadbudowy-2077.png` jest nowa (na main z #2173, obejrzana): lampiony nad Neon Koi wiszą gdzie indziej. Inny tynk na fasadach po lewej to #2169.

**Koszt**
| | teraz, z #2173 | limit |
|---|---|---|
| wierzchołki 14 frontów | 35 979 (mural ok. 290) | 36 000 |
| trójkąty 14 frontów | 17 765 (mural ok. 210) | 18 000 |
| trójkąty na telefonie | 2477 | 2500 |
| światło na ścianie kliniki | 1,82% | 2% |

Zapas wierzchołków to już tylko 21: następna porcja z bryłami na tych domach musi najpierw coś odchudzić.

**Dowód:** `wall-mural`, `mural-texture`, `facade2077-mural`, `facade2077-crown`. Mutacje: poza równoważnymi zostały dwie bez testu (słabszy żar korony mógłby trafić też na sąsiedni dom w67499283, 3 do 5 cm wysokości) i jedna bez wyniku (`mural.ts:24`, limit 900 s).

**Nie sprawdzono:** telefonu i karty graficznej. Generator obrazu nie ma własnego testu; uruchomiony ręcznie przy kontroli dał te same bajty obu obrazów i pliku linii.
