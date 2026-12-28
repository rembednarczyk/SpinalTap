Naprawia: G-2012, G-2014, G-2032, G-2033, G-2034

Pięć drobnych usterek postaci. Każda najpierw odtworzona pomiarem albo testem na main, każda ma osobny commit.

## Zmiana
- **Reszta skóry i stroju pod kurtką Hebi (G-2014).** Część zostawiona pod kurtką nie dostawała strony trójkątów (`sideOrientation`) z modelu, więc rysowała się odwrotną stroną: szary kark, białe podkolanówki, jasny tułów. Teraz ją kopiuje. Obejście z podwójną skórą w modelu zostaje.
- **Prześwietlona kurtka po zmianie ubrania (G-2012).** Ta sama przyczyna w samej kurtce: 2-4% jej powierzchni było zwrócone na zewnątrz, teraz ponad 95%. To był błąd gry, a nie podglądu: ten sam kod ubiera postać w świecie, w ekwipunku i w podglądzie.
- **Czapka z wariantu wyglądu (G-2034).** Rozmiar bierze z czaszki, jak hełm i chusta, a włosy są cięte przy rancie. Najmniejsza odległość od czaszki na sześciu zmierzonych głowach: 26-74 mm przed, ok. 3 mm po.
- **Skaner a nakrycia głowy (G-2033).** Skaner obejmuje teraz też hełm, czapkę i chustę, tylko wtedy, gdy je widać.
- **Telefon w dłoni (G-2032).** Telefon leży na palcach, a kciuk jest nad ekranem. Miejsce telefonu idzie za wielkością dłoni, cztery palce prawej dłoni prostują się pod nim, kciuk trzyma ruch klipu, tylko jego nasada zgina się najwyżej do połowy. Ruch ramion, nadgarstków i lewej dłoni bez zmian. Najgłębsze wejście prawej dłoni w telefon: kobiety i mężczyźni 6,0 mm przed, najwyżej 0,4 mm po; dziecko 6,0 mm przed, 1,9 mm po (6 mm to połowa grubości telefonu).

## Do wiadomości
- G-2032: przy pisaniu lewa dłoń z klipu bywa w miejscu telefonu. W pomiarze 24 s przecina go w 4 z 28 chwil u jednej kobiety i u dziecka (do 6 i 4 mm). Bez zmiany ruchu rąk nie da się tego usunąć; w rozmowie przy uchu nie występuje.
- G-2033: na wskazanej postaci w hełmie różnicę widać głównie na brzegu, bo hełm i tak zalewa powiększony obrys głowy. Chusta, wcześniej zalana jednolitym kolorem przez ten sam obrys, ma teraz własny obrys i lekkie wypełnienie. Samo zalewanie wskazanej postaci jednym kolorem jest starsze i nie należy do tej zmiany.
- G-2034: gęste włosy Tomo wystają spod rantu czapki na boki.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/postacie-drobne.json`: 24 z 24. `pnpm gates`: zielone (7 z 7). Arkusze przed i po obejrzane. Złote hashe, budżety i migawki e2e bez zmian: na żadnej migawce nie ma kurtki Hebi, czapki z wariantu ani telefonu w dłoni modelu.

Nie sprawdzono: gry na prawdziwym telefonie i testów e2e (puszcza je CI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
