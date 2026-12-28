Naprawia: G-2012, G-2014, G-2032, G-2033, G-2034

Pięć drobnych usterek postaci. Każda najpierw odtworzona pomiarem albo testem na main, każda ma osobne commity.

## Zmiana
- **Reszta skóry i stroju pod kurtką Hebi (G-2014).** Część zostawiona pod kurtką nie dostawała strony trójkątów (`sideOrientation`) z modelu, więc rysowała się odwrotną stroną: szary kark, białe podkolanówki, jasny tułów. Teraz ją kopiuje. Obejście z podwójną skórą w modelu zostaje.
- **Prześwietlona kurtka po zmianie ubrania (G-2012).** Ta sama przyczyna w samej kurtce: 2-4% jej powierzchni było zwrócone na zewnątrz, teraz ponad 95%. To był błąd gry, a nie podglądu: ten sam kod ubiera postać w świecie, w ekwipunku i w podglądzie.
- **Czapka z wariantu wyglądu (G-2034).** Rozmiar bierze z czaszki, jak hełm i chusta, a włosy są cięte przy rancie. Najmniejsza odległość od czaszki na sześciu zmierzonych głowach: 26-74 mm przed, ok. 3 mm po.
- **Skaner a nakrycia głowy (G-2033).** Skaner obejmuje teraz też hełm, czapkę i chustę, tylko wtedy, gdy je widać.
- **Telefon w dłoni (G-2032).** Dwa chwyty, bo klipy są dwojakie.
  - Pisanie: telefon leży na palcach, kciuk rusza się nad ekranem jak w klipie, tylko jego nasada zgina się najwyżej do połowy.
  - Rozmowa (przy uchu i w chodzeniu): dłoń podchodzi do policzka bliżej, niż gruby jest telefon w dłoni, więc postać trzyma jego przedni brzeg między kciukiem a palcem wskazującym, od ucha do szczęki. Pozostałe palce zostają z klipu.
  - Zmieniają się tylko palce prawej dłoni i miejsce telefonu. Nadgarstki, łokcie, ramiona i lewa dłoń: 0,0 mm różnicy do main (35 postaci, 40 s, razem z podnoszeniem i opuszczaniem telefonu).

| Pomiar | przed | po |
|---|---|---|
| Chwile rozmowy, w których skóra głowy jest w telefonie (35 postaci w obu klipach, po 48 chwil) | 902 z 3360 | 0 |
| Prawa dłoń w telefonie, rozmowa | 6,0 mm | najwyżej 1,0 mm |
| Prawa dłoń w telefonie, pisanie | 6,0 mm | dorośli najwyżej 1,0 mm, dziecko 1,9 mm |

6 mm to połowa grubości telefonu. Po zmianie skóra głowy nie wychodzi też nigdzie za płaszczyznę ekranu w obrysie telefonu, najmniejszy zapas to 0,3 mm.

## Do wiadomości
- G-2032: przy pisaniu lewa dłoń z klipu bywa w miejscu telefonu: u dziecka w 9 z 48 chwil (do 4 mm), u dorosłych najwyżej w 4 z 48 (do 6 mm); pisanie zmierzone na 10 osobach. Bez zmiany ruchu rąk nie da się tego usunąć; w rozmowie nie występuje.
- G-2032: w rozmowie palec wskazujący bywa do 5 mm od telefonu, a trzy pozostałe palce są obok niego, nie na nim.
- G-2032: telefon u głowy może przechodzić przez długie włosy i chustę; mierzona jest skóra głowy, nie włosy.
- G-2033: na wskazanej postaci w hełmie różnicę widać głównie na brzegu, bo hełm i tak zalewa powiększony obrys głowy. Chusta, wcześniej zalana jednolitym kolorem przez ten sam obrys, ma teraz własny obrys i lekkie wypełnienie. Samo zalewanie wskazanej postaci jednym kolorem jest starsze i nie należy do tej zmiany.
- G-2034: gęste włosy Tomo wystają spod rantu czapki na boki.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/postacie-drobne.json`: 44 z 44. `pnpm gates`: zielone (7 z 7). Arkusze przed i po obejrzane. Złote hashe, budżety i migawki e2e bez zmian: na żadnej migawce nie ma kurtki Hebi, czapki z wariantu ani telefonu w dłoni modelu.

Nie sprawdzono: gry na prawdziwym telefonie i testów e2e (puszcza je CI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
