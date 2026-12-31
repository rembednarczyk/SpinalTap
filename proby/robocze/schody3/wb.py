import json
d=json.load(open("/tmp/claude-0/s/999399459739/scratchpad/schody3/wb/wb.json"));d=d.get('wynik',d)
print(len(d['found']))
for f in d['found'][:40]:print(f)
for s in d['st']:print(s['id'],s['tags'],[(round(p['x'],1),round(p['z'],1)) for p in s['line']]);print(s['s'])
