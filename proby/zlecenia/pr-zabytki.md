
Pod `?look=elewacje` domy z rejestru zabytków, których OpenStreetMap nie oznacza, miały odpadający tynk, spękania i rdzę jak zwykłe domy. Teraz 124 takie domy ich nie mają, zgodnie z regułą P3a-3 z ADR-0143.

**Zmiana:** 141 domów dostało w danych mapy znacznik `listed` (importer, `data/nid/register.json`), w tym Rynek 8 i Archidiakońska 3 z dawnej tabeli w kodzie. Obrys i numer wpisu pochodzą z usługi mapowej NID, adres z wykazu NID z 13.08.2026. Dopasowanie: 88 domów zgodnym obrysem, 49 jako część obiektu z rejestru, 4 obrysem ponad połowy domu i adresem.

**Wątpliwe, bez znacznika (13, w tym samym pliku z powodem):** m.in. Rynek 20 (kamienica cukierników) i Dom Słów, które nie mają własnego wpisu, oraz Noworybna 3 z innym adresem w rejestrze.

**Nic poza śladami:** w 14 kaflach mapy doszedł tylko ten znacznik. Nadbudowy, graffiti, podpisy i reklamy bez zmian, złoty hash też.

**Do decyzji:** 11 z 14 frontów 2077 na Krakowskim jest w rejestrze i nadal ma ślady z własnego stanu frontu. 70 innych domów z listy ma nadbudowę 2077, jak dotąd.

**Dowód:** testy listy padają na wersji z main i przechodzą po zmianie (S/zabytki-dowod), mutacje 16/16 (S/zabytki-mut2), bramki zielone (S/zabytki-gates, typy S/zabytki-gates2). Kadry przed i po z Grodzkiej, Rybnej i Lubartowskiej: S/zabytki-zdj1/ark.png.

**Nie sprawdzono:** telefonu i prawdziwej karty graficznej.
