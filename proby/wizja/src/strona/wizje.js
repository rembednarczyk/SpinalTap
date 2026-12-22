// Jedna tablica wizji. Dołożenie wizji to jeden wpis; build.mjs publikuje tylko te, które mają kod i komplet obrazów shots/<id>-<kadr>[-pion].png.
// dzis: true pokazuje przycisk „Dziś w grze” ze zrzutem obecnej wersji z tego samego miejsca.
export const WIZJE = [
  { id: 'polichromia', nazwa: 'Polichromia', opis: 'Reklama stała się malowidłem, a za Bramą Krakowską stoi miasto z patronami rzemiosł.', tlo: '#14244a', tekst: '#f3e7cd', znak: '#e2b454', naZnaku: '#1b1408' },
  { id: 'plakat', nazwa: 'Plakat', opis: 'Miasto z papieru i farby, a nad dachami kozioł z herbu Lublina na winorośli.', tlo: '#efe5cf', tekst: '#17130f', znak: '#bf2f12', naZnaku: '#fff8ea' },
  { id: 'linoskoczkowie', nazwa: 'Linoskoczkowie', opis: 'Noc po ulewie: nad dachami wisi na linach żyrandol wielkości całej dzielnicy.', tlo: '#0e1715', tekst: '#e9e1d0', znak: '#ffcb8a', naZnaku: '#1c130a' },
  { id: 'pelna-moc', nazwa: 'Pełna moc', opis: 'Dzisiejsza gra bez ograniczeń technicznych, z arkologią Tessenu za bramą.', tlo: '#19132a', tekst: '#f2e6f0', znak: '#ff7fb0', naZnaku: '#1d0714', dzis: true },
];
export const KADRY = [['mega', 'Megabudowla'], ['zdobienia', 'Zdobienia'], ['prog', 'Próg kliniki'], ['dachy', 'Dachy']];
