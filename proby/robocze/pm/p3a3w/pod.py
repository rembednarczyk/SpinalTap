import json,sys
# pod.py <plik> <godzina> <kadry> [WxH] [dodatkowe parametry]
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/'; K=json.load(open(P+'kadry.json')); a=sys.argv
w,h=map(int,(a[4] if len(a)>4 else '1280x720').split('x'))
json.dump({"wspolne":{"parametry":f"seed=3&weather={'rain' if a[2]=='22' else 'clear'}&look=full,elewacje&crowd=off&traffic=off"+(a[5] if len(a)>5 else ''),"godzina":int(a[2]),"rozmiar":[w,h]},"kadry":{k:K[k] for k in a[3].split(',')},"zdjecia":[{"kadry":a[3].split(',')}]},open(P+a[1],'w'))
