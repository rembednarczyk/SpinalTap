import json
D='/tmp/claude-0/s/999399459739/scratchpad/rece2-mut/'
m=[x for x in json.load(open(D+'d2.json'))['mutacje'] if x['nazwa'] in('DOWN -0.6','DOWN 1.05','ELBOW_OUT 1.8','LADEN 0')]
json.dump({"opis":"uzup","testy":[],"mutacje":m},open(D+'e1.json','w'),ensure_ascii=False,indent=1);print(len(m))
