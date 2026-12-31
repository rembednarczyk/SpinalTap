#!/usr/bin/env python3
"""Kopia szablonu workflow z nazwą i opisem konkretnej pracy (życzenie użytkownika 29.12).
Użycie: nazwij.py <paczka|etap2> <krótka-nazwa> "<opis po polsku: co i dla kogo>"  -> ścieżka skryptu"""
import json, os, re, subprocess, sys
S = '/tmp/claude-0/s/999399459739/scratchpad'
szablon, nazwa, opis = sys.argv[1:4]
zwiazane = sys.argv[4:]  # G-NNN, ADR-NNNN[:etap]: karta na tablicy („W toku”); zdjęcie: pnpm board praca <nazwa>
if not re.fullmatch(r'[a-z0-9-]{4,48}', nazwa): sys.exit('nazwa: małe litery bez ogonków, cyfry i myślniki, 4-48 znaków')
if not 15 <= len(opis) <= 140: sys.exit('opis: 15-140 znaków')
s = open(f'{S}/{szablon}-workflow.js').read()
m = re.search(r'export const meta = \{.*?\n?\}(?=\n)', s, re.S)
meta = m.group(0)
meta, a = re.subn(r"name: '[^']*'", lambda _: 'name: ' + json.dumps(nazwa), meta, count=1)
meta, b = re.subn(r"description: '[^']*'", lambda _: 'description: ' + json.dumps(opis, ensure_ascii=False), meta, count=1)
if a != 1 or b != 1: sys.exit('szablon bez name albo description')
p = f'{S}/wf/{nazwa}.js'
open(p, 'w').write(s[:m.start()] + meta + s[m.end():])
print(p)
B = '/home/user/SpinalTap/tools/orkiestracja/refresh-board.py'
tytul = opis.split(':')[0][:110]
r = subprocess.run(['python3', '-I', B, 'praca', nazwa, tytul, opis, *zwiazane], capture_output=True, text=True)
print((r.stdout or r.stderr).strip(), file=sys.stderr)
