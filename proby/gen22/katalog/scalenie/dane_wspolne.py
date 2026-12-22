# Tabele wspólne dla wszystkich kart: różnice bryły między poziomami, styk z podłogą, miejsca cięcia ubrań, siłowniki, ośmioro nazwanych.
# BRYLA: wymiary widocznych brył w mm na poziomach 1-4. Sąsiednie poziomy 1-3 muszą się różnić o co najmniej 8 mm, w kartach dużych o 26 mm (sprawdza buduj.py).
B = lambda **k: k
BRYLA = {
 'palce-mechaniczne': B(opaska_klykci_mm=[14,14,26,10]),
 'dlon-plytowa': B(plyta_grzbietu_mm=[0,60,84,0]),
 'dlon-zebrowa': B(pret_wystaje_mm=[14,0,0,0], poprzeczka_dl_mm=[0,0,60,0]),
 'chwytak-trojpalczasty': B(skrocona_szczeka_mm=[26,0,0,0], oslona_glowicy_mm=[0,0,30,0]),
 'hak-dwudzielny': B(oslona_sworznia_mm=[0,22,22,22], klips_mm=[0,0,30,0]),
 'karwasz-plytowy': B(przerwa_plyt_mm=[30,0,0,0], dlugosc_mm=[170,170,200,150]),
 'przedramie-listwowe': B(lata_mm=[40,0,0,0], szerokosc_listwy_mm=[22,22,70,22]),
 'przedramie-bebnowe': B(narzedzie_wystaje_mm=[34,0,0,0], kaptur_dl_mm=[0,0,84,0]),
 'reka-robocza': B(skrzynka_napedu_mm=[30,0,0,0], odbojnik_mm=[0,0,30,0]),
 'reka-ciegnowa': B(lej_dl_mm=[90,120,150,120]),
 'reka-zebrowa': B(rozstaw_szyn_mm=[0,42,42,42], plyta_ramy_mm=[0,0,60,0]),
 'reka-plytowa': B(naramiennik_mm=[0,150,165,0], oslona_lokcia_mm=[0,0,70,0]),
 'reka-harmonijkowa': B(lata_mm=[60,0,0,0], polpierscienie_mm=[0,0,60,0]),
 'gniazdo-barku': B(najdluzszy_przewod_mm=[120,80,30,0]),
 'stopa-plytowa': B(nosek_dl_mm=[0,0,30,0]),
 'noga-ploza': B(druga_blacha_mm=[160,0,0,0]),
 'noga-kolek': B(trojnik_mm=[40,0,0,0]),
 'noga-plytowa': B(przerwa_nad_stopa_mm=[30,30,0,0]),
 'noga-podporowa': B(przedluzka_mm=[40,0,0,0]),
 'kolano-krazkowe': B(oslona_rzepki_mm=[0,70,70,0], szyna_ogranicznika_mm=[0,0,60,0]),
 'noga-zebrowa': B(rozstaw_szyn_mm=[0,50,50,50], oslona_kolana_mm=[0,0,90,0]),
 'noga-schowkowa': B(butelka_wystaje_mm=[40,0,0,0], skrzynka_dl_mm=[200,200,240,150]),
 'orteza-nogi': B(dlugosc_mm=[640,760,760,760], pas_biodrowy_mm=[34,34,64,20]),
 'oko-oprawa': B(),
 'plyta-oczodolu': B(szerokosc_mm=[104,78,78,70], wysokosc_mm=[62,62,88,62]),
 'ucho-modul': B(obejma_mm=[30,0,0,0], zaczep_mm=[0,0,30,0]),
 'ucho-cewka': B(plaster_mm=[54,0,0,0], przewod_dl_mm=[70,70,0,0]),
 'malzowina': B(drut_wystaje_mm=[10,0,0,0]),
 'panel-skroni': B(brak_plytki_mm=[44,0,0,0], skrzydelko_mm=[0,0,28,0]),
 'szyna-skroniowa': B(ramie_dl_mm=[120,90,60,90]),
 'pole-gniazd': B(najwieksze_gniazdo_mm=[22,14,30,6]),
 'pokrywa-ciemienia': B(dlugosc_mm=[84,112,112,100], wysokosc_mm=[80,80,106,74]),
 'grzebien-chlodzacy': B(dlugosc_mm=[104,130,156,110]),
 'antena': B(),
 'zuchwa': B(pret_dl_mm=[60,0,0,0], ramie_do_ucha_mm=[24,24,54,0]),
 'nos-filtr': B(boczne_wyloty_mm=[0,0,12,0]),
 'krtan-glosnia': B(szerokosc_mm=[60,46,46,14], przycisk_sr_mm=[0,0,12,0]),
 'porty-karku': B(rozstaw_mm=[0,24,0,16]),
 'wtyk-glowny': B(lancuszek_mm=[30,0,0,0], wysokosc_mm=[42,42,52,16]),
 'obrecz-szyi': B(zawleczka_mm=[30,0,0,0], kolnierz_na_obojczyki_mm=[0,0,30,0]),
 'klapa-mostka': B(ramka_tasmy_mm=[14,0,0,0], szerokosc_mm=[58,58,70,58]),
 'plyta-barku': B(pasy_mm=[30,0,0,0], po_ramieniu_mm=[130,130,160,120]),
 'filtr-krwi': B(rurka_dl_mm=[90,0,0,0], dlugosc_mm=[70,70,90,20]),
 'kregoslup': B(najszerszy_segment_mm=[90,60,60,40], tablica_mm=[0,0,90,0]),
 'listwa-ledzwiowa': B(wysokosc_pasa_mm=[48,80,110,34]),
 'chlodnica-lopatkowa': B(mniejsza_kratka_mm=[84,118,118,60], klapa_mm=[0,0,150,0]),
 'ucho-asekuracyjne': B(kablak_dl_mm=[80,62,62,40], plytka_mm=[60,60,84,40]),
 'uchwyt-narzedzi': B(wystaje_poza_plytke_mm=[90,40,0,0]),
 'stelaz-plecowy': B(ladunek_wysokosc_mm=[300,400,460,420]),
 'czujnik-ramienia': B(plaster_mm=[64,0,0,0], opaska_mm=[0,0,30,0]),
 'kostka-danych': B(zawieszka_mm=[0,24,90,30]),
 'pokrowiec': B(luz_mm=[46,12,12,6], daszek_mm=[0,0,30,0]),
 'laska-kula': B(obejma_mm=[0,90,90,0], podstawa_mm=[26,26,120,30]),
}
# Poziomy robi wykończenie na tej samej bryle; do liczby różnych brył wchodzą raz.
MATERIAL = {'reka-powlokowa', 'noga-powlokowa'}
# Prawdziwe siłowniki: sworznie na dwóch kościach. Każda inna karta nie ma ruchomego napędu i nie może go udawać.
SILOWNIKI = {'reka-zebrowa': [{'poziomy': [1, 2], 'strona': 'L', 'sworznie': ['J_Bip_L_UpperArm', 'J_Bip_L_LowerArm'], 'zakres_st': 120}]}
# Styk z podłogą: środek i długość styku w mm przed osią kostki. Z niego gra ma liczyć wysokość bioder (dziś takiego pola nie ma).
def stopa(srodek, dlugosc): return {'srodek_przed_kostka_mm': srodek, 'dlugosc_mm': dlugosc}
STYK = {'noga-powlokowa': {'jak': 'zdrowa stopa tej osoby'}, 'kolano-krazkowe': {'jak': 'zdrowa stopa tej osoby'}, 'stopa-plytowa': stopa(65, 250), 'noga-ploza': stopa(60, 90), 'noga-kolek': stopa(0, 70), 'noga-plytowa': stopa(65, 250), 'noga-podporowa': stopa(65, 260), 'noga-zebrowa': stopa(65, 240), 'noga-schowkowa': stopa(65, 245)}
# Palce protezy w L1-L3 (te wersje nie mają kości palców): stała poza jako ułamek pełnej pięści gry.
POZA_L1 = {**dict.fromkeys(['palce-mechaniczne','dlon-plytowa','dlon-zebrowa','przedramie-listwowe','przedramie-bebnowe','reka-zebrowa','reka-plytowa','reka-powlokowa','reka-harmonijkowa'], .3), 'chwytak-trojpalczasty': .5, 'reka-robocza': .5, 'hak-dwudzielny': .3, 'reka-ciegnowa': 0}
# Jedyne miejsca, w których ubranie wolno przeciąć. Każdy krój ma na nich podział siatki i gotowe brzegi.
MIEJSCA = {'bark': 'szew rękawa', 'nad-lokciem': 'krótki rękaw', 'nadgarstek': 'mankiet', 'kark': 'tył kołnierza', 'mostek': 'rozpięcie z przodu', 'lopatki': 'dwa pola na plecach', 'bok': 'pole nad pasem, L i P', 'nad-kolanem': 'krótka nogawka', 'srodek-podudzia': 'nogawka podwinięta', 'kostka': 'nogawka nad kostkę'}
CIECIA = {'dlon-plytowa': ['nadgarstek'], 'dlon-zebrowa': ['nadgarstek'], 'chwytak-trojpalczasty': ['nadgarstek'], 'karwasz-plytowy': ['nad-lokciem'], 'przedramie-listwowe': ['nad-lokciem'], 'przedramie-bebnowe': ['nad-lokciem'], 'reka-robocza': ['nad-lokciem'], 'reka-ciegnowa': ['nad-lokciem'],
 'reka-zebrowa': ['nad-lokciem', 'bark'], 'reka-plytowa': ['nad-lokciem', 'bark'], 'reka-powlokowa': ['nad-lokciem', 'bark'], 'reka-harmonijkowa': ['nad-lokciem', 'bark'], 'gniazdo-barku': ['bark'],
 'stopa-plytowa': ['kostka'], 'noga-ploza': ['srodek-podudzia', 'nad-kolanem'], 'noga-kolek': ['srodek-podudzia'], 'noga-plytowa': ['srodek-podudzia', 'nad-kolanem'], 'noga-podporowa': ['srodek-podudzia'], 'kolano-krazkowe': ['nad-kolanem'], 'noga-zebrowa': ['nad-kolanem'], 'noga-schowkowa': ['nad-kolanem'], 'noga-powlokowa': ['nad-kolanem'],
 'wtyk-glowny': ['kark'], 'obrecz-szyi': ['kark'], 'kostka-danych': ['kark'], 'klapa-mostka': ['mostek'], 'plyta-barku': ['bark'], 'filtr-krwi': ['bok'], 'kregoslup': ['lopatki'], 'chlodnica-lopatkowa': ['lopatki'], 'ucho-asekuracyjne': ['lopatki'], 'czujnik-ramienia': ['nad-lokciem']}
# Ośmioro nazwanych, poziomy z tabeli ADR-0132 (w. 95-104), przyjętej przez użytkownika 22.12 (w. 254).
NAZWANI = [
 {'postac': 'Mori', 'pozycja': 'ucho-modul', 'poziom': 2, 'uwaga': 'z własnym kablem do dwóch portów na szyi i własnymi przeróbkami'},
 {'postac': 'Kaito', 'pozycja': 'panel-skroni', 'poziom': 3, 'uwaga': 'po dawnym pracodawcy, numer zdrapany'},
 {'postac': 'Ume', 'pozycja': None, 'poziom': None, 'uwaga': 'bez wszczepu'},
 {'postac': 'Ren', 'pozycja': 'panel-skorny', 'poziom': 1, 'uwaga': 'na dłoni, tylko on'},
 {'postac': 'Oyaji', 'pozycja': 'reka-plytowa', 'poziom': 1, 'uwaga': 'ze złomu, który skupuje'},
 {'postac': 'Kurosawa', 'pozycja': 'lata-skory', 'poziom': 4, 'uwaga': 'wariant linii przy szyi oraz perłowe końce dwóch palców (palce-mechaniczne, poziom 4)'},
 {'postac': 'Genzō', 'pozycja': 'oko-oprawa', 'poziom': 2, 'uwaga': 'wariant „tubus z drona”, niezależny od poziomu'},
 {'postac': 'Nao', 'pozycja': None, 'poziom': None, 'uwaga': 'bez wszczepu, nosi gogle i deck'},
]
