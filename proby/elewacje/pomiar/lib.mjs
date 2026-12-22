// wspólne: stos nazw elementów i klucz kategorii
const S = []; export const nazwy = [], idn = new Map();
globalThis.__W = (n, f) => { S.push(n); try { return f(); } finally { S.pop(); } };
globalThis.__K = (d) => { const k = d[0] + '|' + d[2] + '|' + S.join('>'); let i = idn.get(k); if (i === undefined) { i = nazwy.length; nazwy.push(k); idn.set(k, i); } return i; };
export const W = (n, f) => globalThis.__W(n, f);
const KOL = ['oranzeria', 'wiezyczka', 'maszt', 'nadbudowa', 'lukarna', 'komin', 'dach', 'szczyt', 'attykaRenesans', 'balkon', 'portal', 'gzymsWienczacy', 'naczolek', 'zwornik', 'opaska', 'podokiennik', 'plycina', 'witryna', 'drzwi', 'stolarka', 'bonie', 'kliny', 'pilaster', 'balustradaTralkowa'];
export const kat = (k, rola) => { const [, , p] = k.split('|'); if (!p.includes('nadbudowa') && !p.includes('lukarna')) { if (rola === 'oscieze') return 'oscieze'; if (rola === 'szyba') return 'szyba'; if (rola === 'wnetrze' || rola === 'sprzety' || rola === 'lampa') return 'wnetrze 3D witryn'; }
  for (const n of KOL) if (p.includes(n)) return n; if (rola === 'bonie') return 'naroza boniowane'; if (rola === 'gzyms') return 'kordon'; if (rola === 'rynna') return 'rynna'; if (p === '') return 'inne:' + rola; return p.includes('scianaZwykla') ? 'sciany boczne' : 'mur:' + rola; };
