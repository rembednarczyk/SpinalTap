import json,re,collections
W='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/';mf=open(W+'packages/app/public/models/manifest.json').read().split('\n')
m=json.loads('\n'.join(mf));by=collections.defaultdict(list)
for k,s in m['cast'].items(): by[s['url']].append(k)
line=lambda k:next((i+1 for i,l in enumerate(mf) if l.startswith('    "%s":'%k)),'-')
I='packages/narrative/ink/pl/';A='docs/adr/0076-modele-postaci-npc.md:'
# klucz: (opis i źródło, sprzeczność, co zamyka: K=manifest/kolor, R=rekwizyt, U=krój ubrania, G=głowa, C=ciało)
D={
'kaito':('dorosły, „weathered”, fixer '+A+'28','nastolatek, białe włosy, kamizelka szkolna i pomarańczowy krawat; wpis bez dress','K teraz; G+U'),
'kurosawa':('dorosły, człowiek Kagami, chłodny '+A+'34; „w płaszczu droższym niż cały ten plac” '+I+'sq-hologram.ink:34','bluza z kapturem (G-546), młoda twarz','G+U (płaszcz, garnitur)'),
'mori':('dorosły ripperdoc '+A+'29','twarz nastolatka, włosy namalowane na czaszce, krawat szkolny pod fartuchem; fartuch z zębami (G-505)','G+U'),
'ume':('stara, „W moim wieku noc jest za długa” '+I+'m0.ink:248','twarz nastolatki, gładka skóra; siwizna, laska, spódnica są (doczepki)','G+C+U'),
'hana':('młoda handlarka części '+A+'31; '+I+'m4-targ.ink:29','strój neonowy z uszami i odkrytymi ramionami; brak kieszeni, torby, śladu handlu','U'),
'genzo':('starszy przewoźnik '+A+'32','gładka młoda twarz, pochylenie 0,2 prawie niewidoczne (G-515), krawat','G+C+U'),
'ren':('„Chudy, zarośnięty” '+I+'m0.ink:304; wąż Hebi na karku '+I+'m3-lustro.ink:61','ogolony, bez tatuażu, strój szkolny z krawatem','K (krawat) + tekstura (zarost, tatuaż) + U'),
'fumiko':('dorosła kucharka '+A+'35','uczennica: wstążka, minispódnica','G+U'),
'kenta':('dorosły kucharz '+A+'36','młoda twarz, krawat','K+U; głowa Moriego'),
'goro':('starszy, 30 lat handlu '+I+'m4-ulica.ink:175','młoda twarz, krawat','G+C'),
'oyaji':('stary '+A+'38','twarz nastolatka, młodzieżowa fryzura w siwym kolorze','G+C+U'),
'sachiko':('starsza, „złotko” '+I+'m4-ulica.ink:122','młoda twarz, wstążka','G+U'),
'tetsu':('dorosły właściciel DENKI '+I+'m4-ulica.ink:48-59','włosy fioletowe z ziarna wariantu 105, ten sam wariant co Takumi','K'),
'hideo':('urzędnik Tessen '+I+'m4-ulica.ink:6; „łagodny chłopak, który pije” '+I+'sq-hologram.ink:33','włosy turkusowe z ziarna wariantu 104','K'),
'mei':('młoda śpiewaczka KARAOKE '+I+'m4-ulica.ink:81-96','strój szkolny zamiast scenicznego','U'),
'sabu':('„staruszek na skrzynce” '+I+'enc-kanal.ink:35','młoda twarz, głowa 10,6 cm przed biodrami','G+C'),
'hina':('„Dziewczynka w żółtej pelerynie” '+I+'enc-shinsekai.ink:56','brak peleryny; dziecko w odkrytym neonowym stroju dorosłej (mori.vrm 0,74); proporcje dorosłej','K teraz (plik civilian.vrm); R peleryna; C dziecka'),
'takumi':('chłopak z bukietem '+I+'enc-kanal.ink:5','brak bukietu; wariant jak Tetsu','K+R'),
'shiro':('chudy mężczyzna z kartką '+I+'enc-shinsekai.ink:91','budowa zwykła (build 1), brak kartki','K (build 0,85) + R'),
'tomo':('doker w kamizelce, 22 lata pracy '+I+'enc-doki.ink:5-6','brak kamizelki, młoda twarz','K (vest); G'),
'nobu':('starszy facet z pustym rękawem, kable z ramienia '+I+'enc-shinsekai.ink:7','ma obie ręce, młoda twarz','G + C (kikut)'),
'koji':('chłopak w za dużej kurtce Hebi, głos się łamie '+I+'enc-kanal.ink:94','brak kurtki Hebi, włosy turkusowe z ziarna','U (kurtka Hebi)'),
'daigo':('dorosły, sprzedawca kury '+I+'enc-targ.ink:28','krawat szkolny','K'),
'riko':('śpiewaczka po wytwórni '+I+'enc-targ.ink:82-89','strój szkolny','U'),
'kiku':('kobieta w chuście z diodami '+I+'enc-targ.ink:5; starsza '+A+'202','chusta bez diod, młoda twarz','R (diody) + G'),
'akane':('wdowa, kobieta w fartuchu '+I+'enc-targ.ink:51','accessories puste, więc bez fartucha; uczennica','K (apron) teraz; G+U'),
'barman':('barman Neon Koi '+I+'m0.ink:325','krawat pasuje, twarz młoda','K'),
'koi-regular-1':('bywalec, bez opisu '+I+'m0.ink:341','strój szkolny w barze','U z puli'),
'koi-regular-2':('bywalec, bez opisu '+I+'m0.ink:341','uczennica w barze','U z puli'),
'salaryman':('facet w garniturze, krawat '+I+'enc-shinsekai.ink:32','krótkie rękawy i kamizelka zamiast garnituru','U (garnitur, wspólny z Kurosawą i Hideo)'),
'gull-guard':('strażnik Tessen '+I+'enc-doki.ink:29','kamizelka szkolna w niebieskim, brak munduru','U (mundur Tessen)'),
'mika':('uciekinierka eskorty; zlecenie wyłączone '+I+'m4-doki.ink:3-6','strój szkolny','odłożyć'),
'setsuko':('stara kościelna '+I+'sq-hologram.ink:1,19','twarz nastolatki; chusta, szal, spódnica są','G+C+U'),
'nao':('dzieciak, dziewczynka '+I+'sq-hologram.ink:1,59','jak Hina: odkryty strój dorosłej (mori.vrm 0,76)','K teraz; C dziecka + U'),
}
r=[['klucz','plik','skala','manifest:linia','dzieli plik z','opis ze źródłem','co przeczy opisowi','co zamyka']]
for k,s in m['cast'].items(): r.append([k,s['url'],str(s['scale']),'manifest.json:%s'%line(k),', '.join(x for x in by[s['url']] if x!=k) or 'nikt',*D[k]])
for x in [
 ('archivist','civilian.vrm z puli',0.97,'castle-act3.ts:22-29','pula cywilów','Archiwistka Kagami, finał aktu III '+I+'m3-zrodlo.ink:121-195','brak w CAST_OF_SPAWN (sim/src/content/cast.ts:10-52), więc losowa: siwa uczennica w czapce, pochylona','K: wpis w cast; potem G+U (kobieta dojrzała, uniform Kagami)'),
 ('kagami-cleaner/guard (7)','ganger.vrm 6, kaito.vrm 1',1.07,'definitions.ts:133,203','pula gangerów Hebi','czyściciele w kamizelkach Kagami docs/lokacje/alchemia-parking-kiosk.md:16','ta sama pula co Hebi (factory.ts:195), maski i czapki z losu','U: mundur Kagami, osobna pula'),
 ('faithful-1..4','mori 2, ganger 1, kaito 1',0.98,'faithful-hologram.ts:173-184','pula cywilów','wierni przy zniczach','dwoje w neonowym stroju z uszami','pula z ubraniem starszych'),
 ('sprzedawcy (44)','ganger 20, civilian 14, mori 7, kaito 3',1.04,'alchemia/sellers.ts','pula cywilów','16 branż ADR-0101','30 różnych par plik i wariant na 44 osoby; pula vendor nieużywana (model-cast.ts:36-41)','R: fartuch, kitel, kamizelka branży (ADR-0101 etap 2e)'),
 ('Bronka','brak',0,'-','-','piecze cebularze docs/adr/0140-smak-nie-klamie.md:16','nie ma postaci','ciało i głowa kobiety dojrzałej, fartuch'),
 ('Sędzia, Pisarz','brak',0,'-','-','w maskach z rogami docs/adr/0141-nocny-trybunal.md:20,96','nie ma postaci','R: maska; głowy nie widać'),
 ('Poborca','brak',0,'-','-','chłopak Hebi z tabletem '+I+'enc-targ.ink:51','mówi, ale nie ma ciała: encounters.ts:40 stawia tylko Akane','U kurtka Hebi + R tablet')]: r.append([str(y) for y in x])
open('tabela-obsady.tsv','w').write('\n'.join('\t'.join(x) for x in r)+'\n')
print(len(r)-1); print({k:len(v) for k,v in by.items()})
men=[k for k,s in m['cast'].items() if s['url'] in('ganger.vrm','kaito.vrm')];print('mężczyźni z krawatem pliku',len(men))
