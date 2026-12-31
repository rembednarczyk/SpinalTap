import json,runpy
m=runpy.run_path('lista_ci.py');kam,z=m['kam'],m['z']
P='&look=full,elewacje&crowd=off&traffic=off'
K=dict(stara_nana=kam(z('nana',583,534),6,-10),stary_akira=kam(z('akira',5,-264),6,5),stary_bzik=kam(z('bzik',557,242),6,0))
json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry='weather=clear'+P,godzina=13),kadry=K,zdjecia=[dict(kadry=list(K))]),open('../l-3.json','w'))
