import json,sys
for p in sys.argv[1:]:
    try: d=json.load(open(p))
    except Exception as e: print(p,e); continue
    for fps in (60,30):
        v=[q['most']*fps/60 for q in d if q['fps']==fps]
        print(p.split('5a-r3-')[1],fps,'kl./s prób',len(v),'max na 1/60 s',round(max(v),1),'ponad 15:',sum(x>15 for x in v))
