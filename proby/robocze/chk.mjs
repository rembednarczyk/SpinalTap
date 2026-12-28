async function x(){
const meta = {
  name: 'lokiec-3dbuilds',
  description: 'Próba 3D Builds na jednej protezie łokcia: budowa bez podglądania wersji z Blendera, potem ślepe porównanie obu wersji',
  phases: [{ title: 'Budowa' }, { title: 'Kadry' }, { title: 'Ocena' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const O = `${S}/lokiec-3dbuilds`
const ZAS = `Zlecenie: ${S}/brief-lokiec-3dbuilds.md (przeczytaj całe). Przedmiot to proteza łokcia dla postaci w grze i nic poza nią: żadnej broni, jej części, akcesoriów, replik ani rekwizytów, w żadnej skali. Pracujesz poza repozytorium, wyniki w ${O}. Nie kończ tury z czekaniem na wynik.`
phase('Budowa')
const a = await agent(`Budujesz protezę łokcia w 3D Builds: część A zlecenia. ${ZAS} Nie otwieraj żadnego pliku wersji z Blendera wymienionego w punkcie A2 i napisz w raporcie, które pliki czytałeś. Jeśli narzędzie czegoś nie potrafi albo odmawia, zapisz dokładny komunikat i oddaj to, co powstało, bez obchodzenia odmowy. Raport do 1500 znaków po polsku: co powstało, trójkąty, zgodność z kartą, kolizje do 105°, czas i praca ręczna, czego nie sprawdzono.`, { label: 'budowa łokcia', phase: 'Budowa' })
if (!a) return { gotowe: false, a }
const K = { type: 'object', required: ['gotowe', 'arkusz', 'klucz', 'liczby', 'uwagi'], properties: { gotowe: { type: 'boolean' }, arkusz: { type: 'string' }, klucz: { type: 'string' }, liczby: { type: 'string' }, uwagi: { type: 'string' } } }
const k = await agent(`Przygotowujesz ślepe porównanie dwóch wersji protezy łokcia: część B zlecenia, bez samej oceny. ${ZAS} Raport budowy (twierdzenia do sprawdzenia, zmierz sam trójkąty, wymiary i kolizje):\n${a}\nZrób te same kadry obu wersji w tym samym świetle i pozach: z 10 m, 3 m i 0,5 m, ręka prosta i zgięta do 105°, z boku i od tyłu. Przeglądarka pojedynczo przez /home/user/bin/seki-heavy. Pliki dla oceniających w ${O}/slepe/ tylko z nazwami X i Y, bez śladu pochodzenia w nazwach i na obrazach; klucz w ${O}/klucz.txt; arkusz X | Y w ${O}/arkusz.png. Obejrzyj arkusz przed oddaniem. gotowe=false, gdy któraś wersja się nie wczytuje albo kadry nie są porównywalne.`, { label: 'kadry X i Y', phase: 'Kadry', schema: K })
if (!k?.gotowe) return { gotowe: false, a, k }
const V = { type: 'object', required: ['X', 'Y', 'lepsza', 'uzasadnienie'], properties: { X: { type: 'object', required: ['czytelnosc', 'staw', 'wykonczenie'], properties: { czytelnosc: { type: 'number' }, staw: { type: 'number' }, wykonczenie: { type: 'number' } } }, Y: { type: 'object', required: ['czytelnosc', 'staw', 'wykonczenie'], properties: { czytelnosc: { type: 'number' }, staw: { type: 'number' }, wykonczenie: { type: 'number' } } }, lepsza: { type: 'string', enum: ['X', 'Y', 'remis'] }, uzasadnienie: { type: 'string' } } }
const o = await parallel([1, 2].map((i) => () => agent(`Oceniasz na ślepo dwie wersje, X i Y, tej samej protezy łokcia dla postaci w grze w stylu cyberpunkowego anime. Otwórz obrazy z ${O}/slepe/ (tylko ten katalog, żadnych innych plików ani kluczy)${i === 2 ? ', zaczynając od Y' : ''}. Oceń każdą od 0 do 10: czytelnosc (z 3 i 10 m widać, że to proteza stawu), staw (wiarygodność mechaniczna przy ręce prostej i zgiętej), wykonczenie (z 0,5 m: krawędzie, przebicia, przyleganie do ciała, spójność z rysunkiem gry). Wskaż lepszą i uzasadnij konkretami z obrazów, do 900 znaków po polsku.`, { label: `ocena ${i}`, phase: 'Ocena', schema: V })))
return { gotowe: true, a, k, oceny: o }
}
