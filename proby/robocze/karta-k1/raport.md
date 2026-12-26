**K1/K3, etap A.** Gałąź `perf/kreska-karta`, commit e4b2d0515 (próba, domyślnie wyłączona, bez PR). Przełącznik: `?proba=auta,kafle,kafle32,meble75,wszystko75,probki,znormalna`.

**Rekomendacja: najpierw „auta”, potem kafle 64 m. Reszty nie wdrażać.**

**Liczby** (20:00, deszcz, 806x271; wywołania / tys. trójkątów)
| |Rynek bufor|obraz|klatka|Krakowskie bufor|obraz|klatka|dach bufor|obraz|klatka|
|-|-|-|-|-|-|-|-|-|-|
|dziś|130/2516|190/2601|385/5270|211/4751|307/4845|570/11410|61/4633|99/4722|193/11130|
|auta|bez zmian|||211/3046|307/3140|570/6290|61/2927|99/3017|193/6020|
|auta+kafle 64|156/1662|216/1747|437/3560|237/2331|333/2425|622/4860|87/2213|125/2302|245/4590|
|to samo+meble do 75 m|131/1172|216/1747|412/3070|213/1683|333/2425|598/4210|63/1565|125/2302|221/3940|

Same kafle 32: 541, 726 i 335 wywołań, tylko 0,2–0,5 mln mniej niż 64.

**Piksele ponad próg 0,2** (806x271, 13:00 i 22:00; czas i losowość zamrożone)
|droga|dziś|`look=full`|ryzyko|praca|
|-|-|-|-|-|
|szum|0|do 10, w ruchu do 28|||
|auta|0|do 12 (szum)|małe|1 plik + test|
|1: kafle 64|0|do 18 (szum)|małe|3–4 pliki|
|2: meble do 75 m|ulica 0, dach 3 noc, 34 dzień|odpada, kreska sięga dalej|średnie|mała|
|3: próbki bufora|850–5761|63–2159|blokuje|500–700 linii|
|4: normalne z głębokości|719–6991|55–2717|blokuje|250–350 linii|

- Auta+kafle na dachu w dzisiejszym wyglądzie: 0 różnych pikseli, także w 1833x616 i w 12 klatkach przejazdu.
- Krakowskie szumi samo (coś rusza się mimo zamrożenia). Tam kafle różnią się od „dziś” tyle, co dwa zdjęcia „dziś”, też w ruchu.
- Droga 2 w przejeździe nad dachami w dzień: 13–33 px w każdej klatce, więc krawędzie mogą migotać.
- 3 i 4 to najlepsze przypadki, bez pełnego wdrożenia. Na arkuszu giną albo dochodzą kreski na kablach, włosach i bruku.

**Do decyzji przed etapem B: limit wywołań.** Kafle dodają 52 wywołania na klatkę, a `rynek-modele` ma limit 378 (ADR: 368). Trzeba łączyć sąsiednie kafle w jedno wywołanie (nie sprawdzone) albo podnieść limit. „Auta” wywołań nie dodają.

**Telefon.** W `?koszt=karta` jest okno „bufor geometrii stoi, kreska rysuje”, w miejscu podwójnej liczby pikseli (nie wchodziła do wyniku; dalej 4 min 45 s). Sprawdzone w grze: bufor 151 → 0 wywołań, przebiegi zostają. Różnica do okna „bez kreski” oddzieli geometrię od przebiegów, czyli da górną granicę dla 3 i 4. Kafle: osobny pomiar z `&proba=auta,kafle`. Pomiar stoi na Rynku, gdzie zaparkowanych aut nie widać, więc zysku z „aut” nie pokaże.

**Nie sprawdzono:** telefonu, milisekund, zacięć przy podmianie indeksów, pełnych bramek (testy ruszanych plików i typy zielone), przejazdu w `full` poza Krakowskim. Próba dzieli meble po trójkątach; wdrożenie powinno po meblu.

Dane: /tmp/claude-0/s/999399459739/scratchpad/karta-k1/ (pelna, pusto, kon, koszt2; skrypty w proba; arkusz ark-krak.png).
