## Pierwsze wybudzenie: FPP, niski materac, Mori zaczyna rozmowę

Decyzje użytkownika z 16 i 17.12. Nowa gra zaczyna się w widoku FPP, z rozmytym obrazem, który przez ok. 3,5 s się wyostrza. Seki leży na niskim materacu w gabinecie Moriego i wstaje klipem Mixamo „Stand Up”. Potem Mori sam zaczyna rozmowę (`wake_up`).

- Klip `standUp`: plik `Stand Up.fbx`, przycięty do 6,5 s (98 klatek przy 15 kl./s). Importer dostał nowe pole manifestu `until`.
- Materac 1,6 × 0,9 × 0,16 m na podłodze gabinetu. Punkt startu jest za końcem materaca, a korzeń obniża się o wysokość materaca, gdy Seki siada (1,8–3,4 s klipu).
- `WakeController` (app) przez 8,5 s blokuje wejście gracza, potem otwiera rozmowę. Scena działa tylko bez `?seed`, chyba że jest `?wake=on`, i nigdy w `?reference`, więc dotychczasowe testy i e2e startują jak przedtem.
- Tekst `wake_up`: lampa „pod sufitem” zamiast „nad fotelem” i „Powoli” zamiast „Siadaj powoli”, bo Seki już stoi, gdy Mori się odzywa.

### Ryzyka
- Materac to na razie bryła z bloku „concrete”. Model `rd-clinic-mattress` trzeba dorobić w Blenderze, którego nie ma w kontenerze.
- Wyglądu w przeglądarce nie oglądano.

### Bramki
U autora wszystkie zielone (`wybudzenie-gates2`), złoty hash bez zmian. Testy `wake-session`, `wake-clip` i `narrative-runtime` przechodzą.
