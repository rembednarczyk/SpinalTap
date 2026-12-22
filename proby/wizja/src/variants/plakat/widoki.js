// Własne kadry wariantu (nadpisują kit). Metry, układ three.js.
export const WIDOKI = {
  // dwaj bohaterowie w jednym kadrze: dłoń kliniki z bliska po lewej, kozioł nad miastem, KOI i karp zamykają z prawej, kałuża powtarza wszystko
  mega: { poz: [307.5, 0.9, 85], cel: [335, 6, 77], fov: 64, przes: 0.235, pion: { poz: [306, 0.9, 85], cel: [335, 6, 83], fov: 78, przes: 0.18 } },
  // aparat uniesiony, nie przesunięty: zbiegające się piony robią z kliniki wieżę
  zdobienia: { poz: [319.5, 0.4, 83.7], cel: [321.5, 5.4, 72], fov: 70, przes: 0.165, ruch: [0.35, 0.12, 0.2], pion: { poz: [320.5, 0.4, 84], cel: [321.4, 6.4, 72], fov: 80, przes: 0.15 } },
  prog: { poz: [319.6, 0.55, 76.4], cel: [315.4, 3, 93.6], fov: 66, przes: 0.2, ruch: [0.12, 0.08, 0.1], pion: { poz: [319.9, 0.55, 75.9], cel: [316.8, 3, 93.6], fov: 84, przes: 0.2 } },
  dachy: { poz: [297, 20.5, 81], cel: [400, 20.5, 85.5], fov: 70, przes: 0.295, ruch: [0.9, 0.4, 0.6], pion: { poz: [297, 22, 82], cel: [400, 22, 87], fov: 78, przes: 0.2 } },
};
