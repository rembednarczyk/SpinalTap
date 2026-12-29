p='docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md'
L=open(p,encoding='utf8').read().split('\n')
i=next(k for k,l in enumerate(L) if l.startswith('- **Stan P4, porcja koi-witryna'))
j=i+1
while L[j].startswith('  - '): j+=1
N='''- **Stan P4, porcja koi-karp (29.12), karp nad Neon Koi i hologram, który z niego wypływa, za `?look=okna` i w `?look=full`; obraz przyjęty 29.12, film całego przelotu czeka na użytkownika.** Kod w `renderer/koi-carp/`.
  - **Rzeźba** (`carp-sculpture.ts`, wariant A): blacha z łuskami, rurki i światło na rurkach nad szyldem, ogon i płetwy ruszają się powoli. Pojawia się i znika razem z szyldem. Własne siatki, 1494 trójkąty, więc fronty na `low` zostają poniżej 2500. Rurki 3,56 m², z szyldem 1,88% ściany 247 m² (limit 2%).
  - **Lot** (`carp-flight.ts`): od zmierzchu do świtu, jeden w każdej minucie, w odstępach 45 do 75 s. Fala przebiega po rurkach, rzeźba przygasa, ryba odrywa się, płynie 14 s nad deptak, zawraca przed dachem kliniki i rozprasza się w łuski. Rozkład wynika tylko z zegara świata, bez losowania: w pauzie ryba stoi, a dwóch graczy o tej samej godzinie widzi to samo. Tor omija ściany o co najmniej 0,71 m, a drogi patroli dronów o ponad 2,5 m.
  - **Hologram** (`carp-hologram.ts`): jedna siatka i jedno rysowanie tylko w czasie lotu, 1358 trójkątów, kręgosłup podaje procesor, a wygina ją shader. Z bliska lodowa z koralem, w dali koral od grzbietu i lód na brzuchu. W dzień go nie ma, bo na szarym niebie był bladym konturem.
  - **Poświata** (`npr/koi-glow.ts`): barwne światło ryby na ścianach i mokrym bruku liczone od odcinka wzdłuż jej ciała, bez nowej lampy sceny.
  - Symulacja, zapis i skaner o rybie nie wiedzą. Dźwięku nie ma.'''.split('\n')
L[i]=L[i].replace('Rzeźba karpia, hologram i patronka idą w następnych porcjach.','Rzeźba karpia i hologram są w porcji koi-karp niżej.')
L[j:j]=N
open(p,'w',encoding='utf8').write('\n'.join(L))
