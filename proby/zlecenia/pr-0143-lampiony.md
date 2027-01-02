Lampiony na deptaku odbijają się w mokrym bruku także wtedy, gdy kamera patrzy lekko w dół, a w dzień widać ich kolor. Kable nie zasłaniają już postaci z muralu ani szyldu NEON KOI (ADR-0143, G-2152, G-2223, G-2214). Działa za `?look=full` i `?look=full,elewacje`; bez parametru inaczej wiszą tylko trzy losowe kable przy NEON KOI (na `low` jeden): ich końce są nad szyldem.

## Co widać
- **Mokry bruk:** przy pochyleniu 14-30 stopni zamiast gładkiego fioletu są smugi w barwach lampionów, bez skośnych strzępów. Są tylko tam, gdzie wiszą lampiony albo kurtyny neonów: Rynek i brama Muzeum Historii Miasta Lublina wyglądają jak na main. Powyżej 30 stopni gasną, od 42 ich nie ma.
- **Kable:** mural z 15 m ma odsłoniętą twarz, szyję i dłoń.
- **Dzień:** szkło jaśniejsze, turkus i fiolet najbardziej.
- **`low`:** bruk bez smug.

## Dowód
- Mutacje `docs/mutacje/adr0143-lampiony.json`: 153 z 158 wykryte, pięć pozostałych nie zmienia obrazu.
- Kabli 48, lampionów 641, jak na main. Migawka `nadbudowy-2077` nowa, obejrzana.
- Koszt (procesor, SwiftShader, 22 stopnie, `high`): przed ograniczeniem smug od -0,4% do +1,2%, trzy pomiary po nim: +3,5%, -3,5% i +1,1%. Rozrzut jest większy niż limit 0,5%, więc nie da się go potwierdzić.

## Znane braki
- Z x 300 kabel nadal przecina litery L i A w CEBULARZ.
- Lampion w dzień jest ciemniejszy od nieba.
- Migotanie w kadrze `mega` 1,160% (main 1,150%), zmierzone przed ograniczeniem smug.
- Nie sprawdzono na telefonie ani na karcie graficznej.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
