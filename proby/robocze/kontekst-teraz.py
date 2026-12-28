#!/usr/bin/env python3
"""Ile tokenów ma teraz kontekst agenta, który to wywołał. Użycie: python3 -I kontekst-teraz.py <dowolne niepowtarzalne słowo>.
Słowo trafia do dziennika agenta razem z wywołaniem, po nim skrypt poznaje właściwy plik."""
import glob, json, os, sys, time
if len(sys.argv) != 2 or len(sys.argv[1]) < 6: sys.exit(__doc__)
B = '/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f'
for _ in range(6):
    new = [f for f in glob.glob(B + '/subagents/**/agent-*.jsonl', recursive=True) + [B + '.jsonl'] if time.time() - os.path.getmtime(f) < 600]
    for f in sorted(new, key=os.path.getmtime, reverse=True):
        with open(f, 'rb') as h:
            h.seek(max(0, os.path.getsize(f) - 3_000_000)); t = h.read().decode('utf8', 'ignore')
        if sys.argv[1] not in t: continue
        k = 0
        for l in t.splitlines():
            if '"usage"' not in l: continue
            try: u = json.loads(l)['message']['usage']
            except Exception: continue
            k = u.get('input_tokens', 0) + u.get('cache_read_input_tokens', 0) + u.get('cache_creation_input_tokens', 0) or k
        print(f'kontekst {k // 1000} tys. tokenów; ' + ('KONIEC CZĘŚCI: zapisz commit i oddaj przekazanie „DALEJ:”' if k >= 300000 else 'pracuj dalej (granica 300 tys.)')); sys.exit(0)
    time.sleep(1)
print('nie znalazłem dziennika; licz tury, granica ok. 100')
