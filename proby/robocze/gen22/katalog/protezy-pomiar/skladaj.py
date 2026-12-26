# Tabela zbiorcza projektu: brutto poziomu 2 z koszt.py, przelicznik poziomów z próby (5366/4776/3736/2475), odjęcie zdrowej części z konczyny.txt (ganger).
import sys
Z={'palce2':432,'palec':216,'dlon':1078,'przed':1230,'lok':1385,'bark':1856,'nakl':0,'stopa':670,'pol':335,'podu':1150,'kol':1374,'staw':0,'bio':1955}
# id, nazwa pl, nazwa en, rodzina, rodzaj, cięcie, brutto p2, zdrowa, znak z 10 m, 25 m, partia
P=[
('palce-szyny','Palce na szynach','Rail fingers','Żebro','element','palce2',2*144+90,'nie, tylko 3 m','nie','P1'),
('palec-sonda','Palec z sondą','Probe finger','Rewolwer','element','palec',144+60,'nie, tylko 3 m','nie','P1'),
('dlon-plytowa','Dłoń płytowa','Plated hand','Blok','częściowa','dlon',2040,'ciemna dłoń z jasną płytą 60 × 70 mm','słabo','P2'),
('dlon-zebrowa','Dłoń żebrowa','Ribbed hand','Żebro','częściowa','dlon',1270,'prześwity 9–12 mm giną, zostaje chuda ciemna dłoń','nie','P2'),
('chwytak-trojpalczasty','Chwytak trójpalczasty','Three-jaw gripper','Imadło','częściowa','dlon',760,'trzy szczęki, każda 26 mm, prześwit 30 mm','słabo','P3'),
('hak-dwudzielny','Hak dwudzielny','Split hook','Cięgno','częściowa','dlon',510,'brak dłoni, wąski rozwidlony koniec 95 mm','słabo','P3'),
('przedramie-listwowe','Przedramię listwowe','Twin-blade forearm','Resor','częściowa','przed',1430,'podłużny prześwit 26 × 110 mm','słabo','P4'),
('przedramie-bebnowe','Przedramię bębnowe','Drum forearm','Rewolwer','częściowa','przed',2490,'bęben Ø 96 mm, najszerszy punkt ręki','tak','P5'),
('przedramie-harmonijkowe','Przedramię harmonijkowe','Bellows forearm','Harmonia','częściowa','przed',2700,'pierścienie co 27 mm, karbowany zarys','nie','P6'),
('lokiec-krazkowy','Wymieniony łokieć','Replacement elbow','Blok','element','nakl',548,'ciemny bęben Ø 64 mm między odcinkami skóry','nie','P7'),
('reka-zebrowa-lokiec','Ręka żebrowa od łokcia','Ribbed arm, below elbow','Żebro','cała od łokcia','lok',2230,'dwie szyny i pusty środek 28 mm','słabo','P7'),
('reka-robocza-lokiec','Ręka robocza od łokcia','Work arm, below elbow','Imadło','cała od łokcia','lok',1380,'walec Ø 92 mm bez zwężenia przy nadgarstku','tak','P8'),
('reka-ciegnowa-lokiec','Ręka cięgnowa od łokcia','Cable arm, below elbow','Cięgno','cała od łokcia','lok',1300,'taśma przez ramię i cienki trzon','słabo','P8'),
('reka-plytowa-bark','Ręka płytowa od barku','Plated arm, full','Blok','cała od barku','bark',3360,'naramiennik 150 × 120 mm','tak','P9'),
('reka-zebrowa-bark','Ręka żebrowa od barku','Ribbed arm, full','Żebro','cała od barku','bark',2900,'odkryty bęben barku i pusty środek ramienia','słabo','P10'),
('reka-powlokowa-bark','Ręka powłokowa od barku','Skinned arm, full','Powłoka','cała od barku','bark',2480,'opaska 30 mm na barku','nie','P10'),
('reka-harmonijkowa-bark','Ręka harmonijkowa od barku','Bellows arm, full','Harmonia','cała od barku','bark',3400,'karbowany zarys od barku do nadgarstka','słabo','P6'),
('naramiennik-plytowy','Bark płytowy','Plated shoulder','Blok','element','nakl',644,'bryła 150 × 120 mm na barku','tak','P9'),
('gniazdo-barku','Gniazdo barku bez ręki','Open shoulder socket','Cięgno','częściowa','bark',720,'brak ręki, trzy przewody do 120 mm','tak','P9'),
('przodostopie-listwowe','Przodostopie listwowe','Leaf forefoot','Resor','element','pol',150,'nie, tylko 3 m','nie','N1'),
('stopa-plytowa','Stopa płytowa','Plated foot','Blok','częściowa','stopa',480,'kanciasty blok bez buta, 250 × 95 mm','nie','N1'),
('podudzie-ploza','Podudzie z płozą','Running blade shank','Resor','częściowa','podu',640,'pusty tył łydki i łuk płozy 380 mm','tak','N2'),
('podudzie-kolek','Podudzie na trzpieniu','Pylon shank','Cięgno','częściowa','podu',540,'rura Ø 34 mm zamiast łydki','tak','N1'),
('podudzie-piszczelowe','Podudzie płytowe','Plated shank','Blok','częściowa','podu',900,'jasna płyta piszczeli 90 × 260 mm','tak','N3'),
('podudzie-podporowe','Podudzie podporowe','Outrigger shank','Imadło','częściowa','podu',1130,'szeroka stopa 150 mm i dwa pionowe walce','tak','N4'),
('kolano-krazkowe','Wymienione kolano','Replacement knee','Blok','element','nakl',692,'ciemny bęben Ø 96 mm w podwiniętej nogawce','słabo','N5'),
('noga-zebrowa-kolano','Noga żebrowa od kolana','Ribbed leg, below knee','Żebro','cała od kolana','kol',1660,'dwie szyny i prześwit 34 mm na 250 mm','tak','N6'),
('noga-ploza-kolano','Noga z płozą od kolana','Running blade leg','Resor','cała od kolana','kol',1020,'łuk płozy i goły krążek kolana','tak','N2'),
('noga-schowkowa-kolano','Noga ze schowkiem','Locker leg','Rewolwer','cała od kolana','kol',1140,'skrzynka 70 × 200 mm z boku łydki','tak','N5'),
('noga-plytowa-biodro','Noga płytowa od biodra','Plated leg, full','Blok','cała od biodra','bio',1910,'jasne płyty uda i piszczeli z czarną przerwą kolana','tak','N7'),
('noga-powlokowa-biodro','Noga powłokowa od biodra','Skinned leg, full','Powłoka','cała od biodra','bio',1900,'opaska 30 mm nad kolanem przy krótkim dole','nie','N7'),
]
k=(1.12,1,.78,.6); r=lambda v:int(round(v/10)*10)
print('| Nr | Id | Nazwa pl / en | Rodzina | Rodzaj | Trójkąty brutto 1/2/3/4 | Zmiana w postaci (poz. 2) | Z 10 m | Z 25 m | Partia |\n|---|---|---|---|---|---|---|---|---|---|')
for i,p in enumerate(P,1):
    a='/'.join(str(r(p[6]*q)) for q in ((1,1,1,1) if p[3]=='Powłoka' else k)); n=p[6]-Z[p[5]]
    print(f"| {i} | `{p[0]}` | {p[1]} / {p[2]} | {p[3]} | {p[4]} | {a} | {r(n):+d} | {p[7]} | {p[8]} | {p[9]} |")
