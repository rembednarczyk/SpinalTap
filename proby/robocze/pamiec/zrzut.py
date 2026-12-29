"""python3 -I zrzut.py <plik.heapsnapshot> : sterta wg typu i konstruktora (rozmiar własny) i wg właściciela (drzewo dominatorów przybliżone krawędziami BFS)."""
import json, sys, array
from collections import Counter, defaultdict
s = json.load(open(sys.argv[1])); M = s['snapshot']['meta']; N = array.array('q', s['nodes']); E = array.array('q', s['edges']); S = s['strings']; del s['nodes'], s['edges']
F = len(M['node_fields']); nt = M['node_types'][0]; et = M['edge_types'][0]; n = len(N) // F; ix = {k: i for i, k in enumerate(M['node_fields'])}
T, NM, SZ, EC = ix['type'], ix['name'], ix['self_size'], ix['edge_count']
tot = Counter(); cnt = Counter(); per = Counter(); pc = Counter()
for i in range(n):
    o = i * F; t = nt[N[o + T]]; z = N[o + SZ]; tot[t] += z; cnt[t] += 1
    k = (t, S[N[o + NM]][:60] if t in ('object', 'closure', 'native', 'array', 'code', 'hidden', 'object shape') else ''); per[k] += z; pc[k] += 1
print('razem MB', sum(tot.values()) / 1048576, 'węzłów', n)
for t, z in tot.most_common(): print(f'{z/1048576:9.1f} MB {cnt[t]:9d}  {t}')
print('---'); 
for k, z in per.most_common(40): print(f'{z/1048576:9.1f} MB {pc[k]:9d}  {k}')
# BFS z korzenia: każdy węzeł liczony do ścieżki, która dosięga go pierwsza; etykiety krawędzi właściwości.
st = [0] * (n + 1); a = 0
for i in range(n): st[i] = a; a += N[i * F + EC]
st[n] = a
par = array.array('i', [-1]) * n; pe = array.array('i', [-1]) * n; seen = bytearray(n); q = [0]; seen[0] = 1; order = []
while q:
    nx = []
    for u in q:
        order.append(u)
        for e in range(st[u], st[u + 1]):
            if et[E[e * 3]] == 'weak': continue
            v = E[e * 3 + 2] // F
            if not seen[v]: seen[v] = 1; par[v] = u; pe[v] = e; nx.append(v)
    q = nx
ret = array.array('q', (N[i * F + SZ] for i in range(n))); kids = Counter()
for u in reversed(order):
    if par[u] >= 0: ret[par[u]] += ret[u]
def lab(v):
    e = pe[v]; t = et[E[e * 3]] if e >= 0 else ''; nm = E[e * 3 + 1] if e >= 0 else 0
    return (S[nm] if t in ('context', 'property', 'internal', 'shortcut', 'weak') else f'[{"" if t == "element" else nm}]') + ':' + S[N[v * F + NM]][:28]
ch = defaultdict(list)
lim = 1.5 * 1048576
for u in order:
    if par[u] >= 0 and ret[u] >= lim: ch[par[u]].append(u)
print('--- drzewo BFS od 1,5 MB')
def pr(u, d):
    # Zwija łańcuch jedynaków o prawie tym samym rozmiarze.
    p = lab(u)
    while len(ch[u]) == 1 and ret[ch[u][0]] > .92 * ret[u]: u = ch[u][0]; p += ' > ' + lab(u)
    if len(p) > 220: p = p[:90] + ' ... ' + p[-120:]
    print(f'{ret[u]/1048576:8.1f} {"  " * d}{p}')
    if d < 14:
        for v in sorted(ch[u], key=lambda v: -ret[v])[:22]: pr(v, d + 1)
pr(0, 0)
