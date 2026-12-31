import json
F='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/'
K=json.load(open(F+'r4-kadry.json'))
K['zachod']=json.load(open(F+'kon-kadry.json'))['zachod']
K['kongres']={"oko":{"x":270.5,"y":1.6,"z":-79.5},"cel":{"x":271.5,"y":2,"z":-86},"fov":60}
json.dump(K,open(F+'kon-kadry.json','w'))
json.dump({"rozmiar":[1280,720],"wspolne":{"parametry":"weather=rain&quality=low&look=full,elewacje","godzina":22},"kadry":K,"zdjecia":[{"kadry":["ramen","setka","koi","zachod","kongres","prog"]}]},open(F+'kon-pod.json','w'))
