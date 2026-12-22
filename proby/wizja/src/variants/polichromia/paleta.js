// Pigmenty wariantu. Jedyne „światło” to złoto płatkowe i to, co się od niego odbije.
export const K = {
  lapis: '#1d3a72', lapisC: '#10234a', lapisJ: '#4a6ea6', malachit: '#2f6b5a', malachitC: '#1b423a', malachitJ: '#6fa088',
  ochra: '#c08a3a', ochraC: '#7f5522', ochraJ: '#dcb46c', cynober: '#a8371f', cynoberC: '#64190f', cynoberJ: '#cf6a45',
  kosc: '#e8d9bc', koscC: '#bda981', umbra: '#3a2418', umbraC: '#1f120c', zloto: '#d8a23f', zlotoC: '#8a5a1c', zlotoJ: '#f6d98a',
  chrom: '#c3cdd0', chromC: '#5b6a72', roz: '#b9705a', wino: '#5a1f2c', glejta: '#8f9a5b', sadza: '#2a2420',
};
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgb = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, '0')).join(''); };
export const ciem = (c, t = 0.45) => mix(c, '#24140d', t), jasn = (c, t = 0.4) => mix(c, '#f3e6c9', t);
