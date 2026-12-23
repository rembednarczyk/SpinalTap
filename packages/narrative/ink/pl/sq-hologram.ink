// Seki Senshi, zadanie poboczne „Wierni hologramu” (ADR-0108): kościelna Setsuko i dzieciak Nao utrzymują hologram
// kościoła św. Michała nad fundamentami fary na Placu po Farze. Tessen przysyła Hideo z nakazem wyłączenia, Kagami
// chce skanu kościoła. Flagi zadania (quest_step to wątek główny): faithful_warrant (Hideo),
// faithful_offer (Kurosawa), faithful_plan_keep albo faithful_plan_hand (przy projektorze) i zakończenia
// faithful_kept (z faithful_forged albo faithful_bribed), faithful_sold, faithful_surrendered.

// Hideo bierze papiery i paczki tylko po zmroku, w SAKE albo w swojej bramie na Bramowej, daleko od fary.
=== function night_paper() ===
~ return game_hour >= 21 || game_hour < 8

// Setsuko nocą w prezbiterium, za dnia w zachodnim przęśle.
=== setsuko ===
{
- has_flag("faithful_kept"): -> kept
- has_flag("faithful_sold"): -> sold
- has_flag("quest_start:sq_faithful_hologram"): -> waiting
}
{ game_hour >= 20 || game_hour < 6:
    SETSUKO: Uważaj, dziecko. Stoisz tam, gdzie był ołtarz. Dwieście lat niczego, a ja dalej to zamiatam.
- else:
    SETSUKO: Za dnia światło jest dla niego za mocne. Dla kościoła, znaczy. Po zmroku wraca.
}
-> ask

= ask
+ [Jaki kościół? #tone:optional]
    SEKI: Jaki kościół? Jest niski murek i dużo światła.
    SETSUKO: Świętego Michała. Pierwsza parafia miasta w murach. Rozebrali go w latach czterdziestych dziewiętnastego wieku, a kamienie poszły na cudze domy.
    SETSUKO: Co noc stawiamy go z Nao z powrotem. Samo światło, z jednego projektora. Lżejsze od kamienia i nie potrzebuje biskupa.
    -> ask
+ [Wygląda pani na zmartwioną. #tone:main]
    SEKI: Wygląda pani na zmartwioną.
    SETSUKO: Tessen przysłał pismo. Pozwolenie na projekcję wygasło, a urząd wysyła urzędnika z nakazem wyłączenia. Hideo, łagodny chłopak, który pije.
    SETSUKO: A wczoraj przyszedł człowiek z Kagami, w płaszczu droższym niż cały ten plac. Chce skanu z projektora. Każdy kamień kościoła, do ich archiwum.
    SETSUKO: Mam osiemdziesiąt jeden lat. Nie wykłócę się z Tessenem i z Kagami w jeden tydzień. Pomożesz nam?
    ++ [Pogadam z urzędnikiem. #tone:main]
        ~ start_quest("sq_faithful_hologram")
        SEKI: Najpierw pogadam z tym urzędnikiem. Potem zobaczymy, co z płaszczem.
        SETSUKO: Niech cię Bóg prowadzi. Albo ktokolwiek prowadzi takich jak ty. Hideo nocą pije w SAKE na Rynku, a za dnia chodzi Grodzką na autobus.
        -> END
    ++ [To nie mój kościół. #tone:leave]
        SEKI: Nie mój kościół, nie moja wojna.
        SETSUKO: Przez dwieście lat był niczyj. Dał sobie radę.
        -> END
+ [Dobranoc. #tone:leave]
    SEKI: Dobranoc.
    SETSUKO: Zapal po drodze świeczkę, jak jakąś miniesz.
    -> END

= waiting
{
- has_flag("faithful_plan_hand"):
    SETSUKO: Nao mówi, że zabrałaś projektor. Prosiłam o pomoc, nie o posłuszeństwo. To twój wybór.
    SETSUKO: Powiedz tylko Hideo, żeby niósł go ostrożnie.
- has_flag("faithful_plan_keep"):
    SETSUKO: Weź kopertę z tacy, gdyby papier od Nao nie wystarczył. Trzysta dwanaście złotych i guzik.
    ~ set_flag("faithful_envelope")
- has_flag("faithful_offer"):
    SETSUKO: Czyli człowiek w płaszczu znalazł i ciebie. Porozmawiaj z Nao, przy projektorze. Ten kościół jest bardziej jej niż mój.
- has_flag("faithful_warrant"):
    SETSUKO: Hideo pokazał ci nakaz? Trzy noce. Stał pięćset lat, a oni dają mu trzy noce.
- else:
    SETSUKO: Hideo nocą pije w SAKE na Rynku. Za dnia idzie Grodzką na autobus i patrzy w bruk.
}
-> END

= kept
{ game_hour >= 20 || game_hour < 6:
    SETSUKO: Popatrz, ilu przyszło. Pierwszej nocy zapaliłam jeden znicz. Teraz kupuję je skrzynkami.
- else:
    SETSUKO: Wracają teraz co noc. Ludzie, którzy nigdy nie byli w kościele. W światło łatwiej uwierzyć.
}
-> END

= sold
SETSUKO: Mury znowu są ciemne. Wiedziałam, gdzie było każde okno. Teraz muszę je pamiętać sama.
SETSUKO: Kościół ma teraz Kagami. W szufladzie, między cudzymi dzieciństwami.
-> END

// Nao przy projektorze od szóstej wieczorem, za dnia śpi w zachodnim przęśle; na tarasie, gdy projektora już nie ma.
=== nao ===
{
- has_flag("faithful_sold") || has_flag("faithful_surrendered"): -> after
- has_flag("faithful_kept"): -> kept
- has_flag("faithful_plan_keep") || has_flag("faithful_plan_hand"): -> waiting
- has_flag("faithful_offer"): -> choice
- has_flag("quest_start:sq_faithful_hologram"): -> busy
}
{ game_hour >= 18 || game_hour < 4:
    NAO: Nie stój w wiązce. Rzucasz cień na nawę, a nawa to moja najlepsza robota.
- else:
    NAO: Dzienna zmiana to spanie. Wróć po zmroku, kościół włącza się o szóstej.
}
-> END

= busy
NAO: Setsuko mówiła, że cię przysłała. Pogadaj z urzędnikiem Tessenu i z typem z Kagami, potem wróć. Projektor nigdzie się nie wybiera. Póki co.
-> END

= choice
NAO: No to tak. Tessen chce projektor wyłączony i oddany. Kagami chce tego, co w środku. Setsuko chce, żeby dalej działał.
NAO: Skan jest mój. Dwa lata dronem dookoła modelu z brązu i każda stara rycina z biblioteki. To jedyny cały Święty Michał, jaki istnieje.
- (decide)
+ [Po co Kagami kościół? #tone:optional]
    SEKI: Po co Kagami kościół?
    NAO: Zbierają to, czego nikt inny nie trzyma. Ulice, twarze, wspomnienia. Kiedyś odsprzedadzą nam to jako nostalgię.
    -> decide
+ [Niech działa dalej. #tone:main]
    ~ set_flag("faithful_plan_keep")
    SEKI: Niech działa dalej. Urzędnika biorę na siebie.
    NAO: Ugotuję ci pozwolenie, które wygląda lepiej niż prawdziwe. Jak Hideo zacznie mrużyć oczy, Setsuko ma kopertę z tacy.
    NAO: Papiery bierze tylko po zmroku, w SAKE albo w swojej bramie na Bramowej. Za dnia jest uczciwy.
    -> END
+ [Sprzedaj skan Kagami. #tone:main]
    ~ set_flag("faithful_sold")
    SEKI: Skopiuj skan dla Kurosawy. Kagami płaci, a Tessen dostaje martwy projektor.
    NAO: Dobra. To twoje pieniądze. To był mój kościół.
    Nao wpina kabel w deck. Mury nad fundamentami migoczą, rzedną i gasną jeden po drugim, wieża na końcu. Na twoim ekranie zapala się przelew.
    NAO: Gotowe. Kagami ma teraz Świętego Michała. Powiedz im, że dach przecieka.
    -> END
+ [Oddaj projektor Tessenowi. #tone:main]
    ~ set_flag("faithful_plan_hand")
    SEKI: Daj mi projektor. Tessen dostanie go całego, ze skanem, i nikt nie będzie miał kłopotów.
    NAO: Nikt poza kościołem.
    Nao odkręca projektor ze statywu. Kościół nad tobą gaśnie od razu, jak ekran.
    NAO: Hideo bierze rzeczy po zmroku, w SAKE albo na Bramowej. Powiedz mu, że jest cięższy, niż wygląda.
    -> END
+ [Muszę to przemyśleć. #tone:leave]
    SEKI: Muszę to przemyśleć.
    NAO: Myśl szybko. Nakaz mówi: trzy noce.
    -> END

= waiting
{ has_flag("faithful_plan_hand"):
    NAO: Masz projektor. Hideo, po zmroku, SAKE albo Bramowa. Nie upuść go.
- else:
    NAO: Pozwolenie masz w telefonie. Hideo, po zmroku, SAKE albo Bramowa. Albo koperta Setsuko, jeśli woli po staremu.
}
-> END

= kept
NAO: Pozwolenie trzyma. System Tessenu twierdzi, że kościół jest legalny do 2080. Przy okazji dałam mu lepszą dzwonnicę.
-> END

= after
{ has_flag("faithful_sold"):
    NAO: Kagami ci zapłaciło. Gratulacje. Rysuję nowy skan z pamięci. Będzie gorszy.
- else:
    NAO: Tessen ma projektor, ja mam martwy deck i widok na Zamek. Setsuko już nie ma, wiesz? Sąsiedzi mówią, że pojechała do siostry pod miasto.
}
-> END

// Część Hideo, z jego rozmowy (`m4-ulica.ink`): nakaz, pozwolenie i projektor po zmroku (daleko od fary i od Kurosawy na Zamkowej, więc jego przyjście dzieje się poza wzrokiem).
=== faithful_hideo ===
= warrant
{ not night_paper():
    HIDEO: Nie za dnia. O takich nakazach mówię po zmroku. SAKE albo moja brama na Bramowej.
    -> hideo.talk
}
~ set_flag("faithful_warrant")
SEKI: Tessen wyłącza hologram na farze?
HIDEO: Fara. Tak. Noszę ten nakaz w torbie jak kamień. „Nielicencjonowana projekcja obiektu historycznego”.
HIDEO: Trzy noce, potem wyłączam, plombuję projektor i zanoszę do urzędu. Nigdy jeszcze nie wyłączałem kościoła.
HIDEO: I pyta o niego człowiek z Kagami. Kurosawa. Tacy jak on nie pytają, więc się martwię.
-> hideo.talk

= permit
{ not night_paper():
    HIDEO: Nie tutaj, nie za dnia. Takie papiery biorę po zmroku. SAKE albo moja brama na Bramowej.
    -> hideo.talk
}
HIDEO: Pozwolenie dla fary. No dobrze. Pokaż, co masz.
+ [Podaj mu fałszywkę od Nao. #tone:hack]
    ~ set_flag("faithful_forged")
    ~ set_flag("faithful_kept")
    SEKI: Proszę. Przedłużone dziś rano, wszystkie pieczątki.
    HIDEO: Ma nawet pieczęć hologramową. Prawdziwe od cięć budżetu jej nie mają. Dobra, wprowadzę. Wprowadzałem gorsze.
    -> hideo.talk
+ { has_flag("faithful_envelope") } [Daj mu kopertę z tacy. #tone:persuade]
    ~ set_flag("faithful_bribed")
    ~ set_flag("faithful_kept")
    SEKI: Wierni zebrali na opłatę. Trzysta dwanaście złotych. I guzik.
    HIDEO: Opłata to trzysta. Dwanaście za fatygę. Guzik zostaw sobie. Przedłużę sam, na trzy lata, z podpisem.
    -> hideo.talk
+ [Nie teraz. #tone:leave]
    SEKI: Nie teraz.
    -> hideo.talk

= projector
{ not night_paper():
    HIDEO: Na ulicy? Przy ludziach? Po zmroku, proszę. SAKE albo moja brama na Bramowej.
    -> hideo.talk
}
~ set_flag("faithful_surrendered")
~ set_flag("metro_pass")
SEKI: Projektor z fary. Cały, razem ze skanem.
HIDEO: Oszczędziłaś mi nocy ze śrubokrętem. Urząd dziękuje, co nic nie znaczy.
HIDEO: Ale jedno mogę. Służbowa karta na metro, bez limitu. Tessen drukuje je dla ludzi, których nie ma. Teraz trochę jesteś.
-> hideo.talk

// Kurosawa na Zamkowej pod Bramą Grodzką, od nakazu Hideo do końca zadania.
=== faithful_kurosawa ===
{ has_flag("faithful_offer"):
    KUROSAWA: Oferta jest aktualna. Dziecko ma skan, a pani ma zaufanie dziecka. Proszę policzyć.
    -> END
}
-> faithful_kurosawa_pitch ->
-> END

// Oferta Kagami, gdziekolwiek stoi Kurosawa (także w przejściu aktu II i na dziedzińcu Zamku).
=== faithful_kurosawa_pitch ===
~ set_flag("faithful_offer")
KUROSAWA: Plac po Farze. Staruszka i dziecko z projektorem. W naszym archiwum jest dziura w miejscu tego kościoła.
KUROSAWA: Skan w ich projektorze jest jedyny kompletny. Kagami dobrze zapłaci za kopię, a projektor może potem zgasnąć. Tessen dostanie wykonany nakaz. Wszyscy wygrywają.
KUROSAWA: Mnie dziecko nie sprzeda. Przez panią może.
->->

// Ktoś z czuwania przy fundamentach (zakończenie „kept”).
=== faithful_vigil ===
{ game_hour >= 21 || game_hour < 3:
    WIERNY: Setsuko mówi, że okna są tam, gdzie zawsze były. Nigdy ich nie widziałem, ale jej wierzę.
- else:
    WIERNY: Za dnia odpoczywamy. Nocą pilnujemy zniczy, żeby urzędnik widział, że tu nie jest pusto.
}
-> END
