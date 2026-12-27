P='/tmp/claude-0/s/999399459739/scratchpad/pr-p1c.md'; s=open(P).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("Mała maszyna: przed, po, po, przed, po 30 klatek (`medium` z wersji sprzed ostatniej poprawki telefonu). GitHub: po 16 klatek; limit 20 minut uciął ostatni start „przed”, więc na `low` i przy NEON KOI na każdej jakości za „przed” stoi jeden bieg.",
"Mała maszyna: przed, po, po, przed; `high` i `low` po 30 klatek, `medium` po 12 (pomiar weryfikatora na oddawanym kodzie). GitHub: po 16 klatek; limit 20 minut uciął końcówkę, więc za „przed” stoi jeden bieg na `low` i przy NEON KOI na każdej jakości, a na `low` przy NEON KOI jeden bieg stoi też za „po”.")
r("+1,2% / +0,3%","−1,3% / −4,6%"); r("+0,6% / −2,0%","−0,4% / +0,5%")
r("- Próg z planu, najwyżej +5% na `low`, jest spełniony w obu pomiarach.",
"- Próg z planu, najwyżej +5% na `low`, jest spełniony w obu pomiarach.\n- +8,6% / +5,0% na `medium` przy NEON KOI to jeden bieg „przed” na GitHubie; pomiar na małej maszynie tego nie potwierdza.")
r("Do tego 54 piksele przyjętego obrazu na `high` i `medium`, z tolerancją 1%.","Do tego 54 piksele tej samej ulicy z pudełek, policzone przyjętym kodem na `high` i `medium`, z tolerancją 1%.")
i=s.index("- **Mutacje** ("); j=s.index("- **`pnpm dowod`:**")
s=s[:i]+"""- **Podłączenia:** każdy przebieg zna wszystkie nazwy ze swojego GLSL i dostaje do nich wartości, w tym głębię kreski i siatkę neonów. Osobne testy pilnują witryn przy elewacjach 2077, większego trawnika obok skrawka i szyb za plecami na telefonie.
- **Mutacje** (`docs/mutacje/adr0143-p1c.json`): 494 z 494 pada, w tym każda liczba wyglądu w dół i w górę. Podłączenia obejmują 48 wcześniejszych mutacji i 40 nowych, dopisanych po tym, jak 13 podłączeń i pomniejszony obraz okazały się bez testu. W ostatnim przebiegu ruszyły 62 (nowe i te z plików, których dotyczyły uwagi); pozostałe mają wynik z wcześniejszych przebiegów.
"""+s[j:]
r("- Na stojącej wodzie dalej niż ok. 40 m od oka odbity promień trafia we własny bruk i odbicie słabnie.",
"""- Dalej niż ok. 40 m od oka, na kamieniu i na wodzie, odbity promień trafia we własny bruk i odbicie słabnie.
- **Ruch:** przy marszu i obrocie bruk zmienia się między sąsiednimi klatkami mocniej niż bez mokro (marsz ×1,2–1,5, obrót ×1,2–2,3), bo ma więcej kontrastu. Nagłych skoków nie ma: poza zakresem otoczenia o ponad 0,1 jest najwyżej 0,022% pikseli (bez mokro 0,035%).
- Piksel na krawędzi, w połowie kamień, a w połowie drzwi albo zabytek, może odczytać się jako woda. Na zrzutach tego nie widać.""")
open(P,'w').write(s)
