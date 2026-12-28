import json,re,statistics as st,os
os.chdir('/tmp/claude-0/s/999399459739/scratchpad/testy')
exec(open('tab.py').read().split("rows=[]")[0])
R={}
for f in json.load(open('r-koniec.json'))['testResults']:
  for t in f['assertionResults']: R[f['name'].split('/')[-1][:-8]+' > '+t['fullName']]=(t.get('duration') or 0)/1000
G='finds no new place of '
rows=[ # plik, wzorzec przed, wzorce po, sposób
('crowd','a shot sends them running',['a shot '],'trzy testy jednej gry; spokój po 10 s, powrót na trasę po 20 s zamiast po 40 s'),
('w5-street-life','Hideo walks down Grodzka',['Hideo walks down Grodzka'],'trzy testy jednej drogi'),
('bridge-edges-ai','gets from the lower bridge',['gets from the lower bridge'],'osobny test na miejsce'),
('flight-ramps',"leaves every chunk's terrain",["leaves every chunk's terrain"],'schody wybrane raz na kawałek'),
('determinism-cars','a whole PIT',['a whole PIT','ends the same twice'],'hash i powtórka osobno'),
('places-ghosts','loads crowd over ghosts',['crowd'],'wczytanie i powrót osobno, miasto liczone raz'),
('street-content-tiles','answers from the cells near',['answers from the cells near'],'trzy listy osobno'),
('traffic-bodies-beside','by 3 Maja at Żołnierzy Niepodległej, seed 2',['by 3 Maja at Żołnierzy Niepodległej, seed 2,'],'minuta ziarna w dwóch testach'),
('traffic-bodies-bend','seed 12',['seed 12'],'minuta ziarna w dwóch testach'),
('m4-contracts','a save during the raid',['a save during the raid'],'dwa testy'),
('vehicle-look-session',"keeps a street car's look",["keeps a street car's look",'street car'],'rozgrzewka w beforeAll, dwa testy'),
('w3-sabotage',"the hall's patrol walks its loop",['after a save mid-walk','patrol'],'trzy testy jednej gry'),
('traffic-wreck','on a narrow street of one lane (seed 2)',['on a narrow street of one lane (seed 2)'],'dwa testy jednej gry na ziarno'),
('traffic-player-car','stops behind her car',['the traffic and the player'],'wejście do auta i kolejka osobno'),
('look-on-the-spot','sent in the middle of its sweep',['broken off as it looks around'],'osobny test na przypadek'),
('vehicle-carjack','hurts someone it strikes',['hurts someone it strikes'],'wolno i szybko osobno'),
('scene-models-parts','stands every part',['stands every part'],'co drugi model w osobnym teście'),
('alchemia-p2',"takes her from P-1's floor",['takes her from'],'dwa testy jednej drogi'),
('alchemia-market','each keeper answers',['each keeper answers'],'wejście i pięć lad osobno, jedna gra'),
('map-city','builds the rest of the generated',['builds the rest','builds Czech'],'Czechówka osobno'),
('contract-variation',"the mark's trait",["the mark's trait"],'trzy cechy osobno, droga do baru w dwóch testach'),
('bank-between','gives what the slope',['gives what the slope'],'osobny test na zasięg'),
('player-car-p1-ramp','drives up the ramp from P-1',['drives up the ramp','parked','left on P-1'],'wjazd i postój osobno'),
('player-car-p1-ramp','drives down the ramp at half',['drives down the ramp at half'],'gra i rampa w beforeAll'),
('baked-terrain','bakes from the content alone',['bakes from the content alone'],'wypiek w beforeAll, połowy kawałków osobno'),
('baked-terrain','is the table the content',['is the table the content'],'wypiek w beforeAll'),
('model-kurosawa','is a VRoid M00',['is a VRoid M00'],'scena w beforeAll, bez głębokiego porównania scen'),
]+[('glitch-scan',G+k+' ',[G+k+' '],w) for k,w in (('sign-in-cornice','tylko szyldy na wysokości gzymsu'),('prop-in-cornice','tylko bryły na wysokości gzymsu'),('paving-overlap-step','układ par w beforeAll'),('cable-low','kable ułożone w beforeAll'),('vehicle-skin-remnant','skórki odczytane raz'),('vehicle-closeup-door','skórki odczytane raz'))]
o=['| test | CI przed: mediana (maks), s | % limitu 20 s | lokalnie po, s | szacunek CI po | sposób |','|---|---|---|---|---|---|']
for f,a,b,w in rows:
  v=[[x[0]/1000 for x in v] for k,v in unit.items() if f'/{f}.test' in k and a in k]
  p=[x for k,x in R.items() if k.startswith(f+' > ') and any(q in k for q in b)]
  if len(v)<1 or not p: print('??',f,a,len(v),len(p)); continue
  v=max(v,key=st.median); m,M,l=st.median(v),max(v),max(p)
  o.append(f'| {f}: {a.replace(G,"").strip()} | {m:.1f} ({M:.1f}) | {m/20:.0%} ({M/20:.0%}) | {l:.1f} | {l*1.5/20:.0%} | {w} |'.replace('.',',').replace('0,5 s','0.5 s'))
print('\n'.join(o))
open('po-tab.md','w').write('\n'.join(o)+'\n')
