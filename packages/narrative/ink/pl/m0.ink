// Seki Senshi, M0: "Pierwsze zlecenie".
// Speaker prefix convention: "KAITO: ...", "SEKI: ...", "UME: ...". Lines without a prefix are narration.
// Variables below are synced from the domain before each conversation (see narrative-runtime.ts).

VAR quest_step = ""
VAR alias = ""
VAR contract_state = ""
VAR contract_site = ""
// The rolled variation of the running contract as one or two sentences (ADR-0032), "" without one.
VAR contract_variation = ""
VAR contracts_done = 0
// Faction stances from the domain: "hostile", "neutral" or "friendly".
VAR fixers_stance = "neutral"
VAR hebi_stance = "neutral"
VAR civilians_stance = "neutral"
VAR clinic_stance = "neutral"
// ADR-0070: the five tiers next to the three stances; "hostile" here means -50 or worse.
VAR fixers_tier = "neutral"
VAR hebi_tier = "neutral"
VAR civilians_tier = "neutral"
VAR clinic_tier = "neutral"
VAR kagami_tier = "neutral"
VAR tessen_tier = "neutral"

EXTERNAL set_flag(name)
EXTERNAL has_flag(name)
EXTERNAL change_rep(faction, delta)
EXTERNAL set_alias(name)
EXTERNAL unlock_memory(id)
EXTERNAL accept_contract()
EXTERNAL assist_crime()
EXTERNAL complete_contract()
EXTERNAL start_quest(id)
EXTERNAL open_shop(shop)

=== fixer ===
{
- quest_step == "find_fixer": -> first_meeting
- quest_step == "eliminate_courier": -> waiting
- quest_step == "report_back": -> payday
- quest_step == "kaito_job" && not has_flag("kagami_job"): -> ren_job
- else: -> after
}

// The opening (ADR-0038, G-034): Seki comes round in Mori's clinic and finds Kaito at the Neon Koi counter.
= first_meeting
KAITO: No proszę. Chodzący trup z wraku na Krakowskim.
Różowy neon nad ladą brzęczy jak mucha. Pachnie piwem ryżowym i przypalonym chromem. Kaito nogą odsuwa dla ciebie stołek.
KAITO: Felczer mówił, że nie przeżyjesz nocy. Pomylił się. Zdarza mu się.
KAITO: Wyciągnął z ciebie pół metra cudzego kabla. Ciekawe, czyjego.
* [Kim jesteś? #tone:main]
    SEKI: Kim ty jesteś?
    KAITO: Kaito. Załatwiam sprawy. A ty, jak słyszę, nie pamiętasz nawet, jak się nazywasz.
* [Co mi się stało? #tone:main]
    SEKI: Co mi się stało?
    KAITO: Wypadek. Twoje auto, czyjś dron, dużo chromu na asfalcie. Resztę musisz sobie przypomnieć sama.
    KAITO: Jestem Kaito, gdybyś pytała. Załatwiam sprawy.
- KAITO: Potrzebujesz imienia. Ulica nie lubi pustych miejsc.
KAITO: Ratownicy mówili, że w tym wraku walczyłaś z pasami jak z wrogiem. Seki Senshi. Wojowniczka z kroniki wypadków.
* [Niech będzie. Seki Senshi. #tone:main]
    ~ set_alias("Seki Senshi")
    ~ change_rep("fixers", 5)
    SEKI: Niech będzie. Na razie.
* [Moje imię gdzieś jest. Odzyskam je. #tone:main]
    ~ set_alias("Seki Senshi")
    SEKI: Moje imię gdzieś jest. Odzyskam je.
    KAITO: Jasne. Do tego czasu jesteś Seki.
- KAITO: Zapłaciłem za twoje łatanie, więc masz dług. U mnie. I zero perspektyw. Ja mam robotę.
KAITO: Kurier gangu Hebi siedzi w podwórku za myjnią, za Placem Łokietka, od strony Lubartowskiej. Nosi coś, co należy do moich klientów.
KAITO: Zdejmij go. Ma ochronę, więc nie idź tam na spacer.
Kaito sięga pod ladę i kładzie przed tobą pistolet zawinięty w barową ścierkę. Rękojeść oklejona taśmą, na zamku ktoś wydrapał rząd kresek.
KAITO: Unity-9. Nic pięknego, ale się nie zacina. Tego nie powiem o większości ludzi w tym barze.
KAITO: Poprzedni właściciel też był mi winien. Spłacił. Nie pytaj czym.
KAITO: Dopisuję do długu. Magazynek pełny, do tego pudełko naboi. Kule też liczę.
* [Biorę. #tone:main]
    SEKI: Biorę. Leży w dłoni, jakby pamiętała moją rękę.
    KAITO: Może pamięta. W tym mieście wszystko kiedyś do kogoś należało.
* [Do długu? Serio? #tone:main]
    SEKI: Do długu? Pistolet, którym mam ten dług spłacić?
    KAITO: Witaj w Lublinie. Tu nawet kula pracuje na procent.
- KAITO: Potem wróć tutaj, do Neon Koi. Będę przy ladzie.
~ set_flag("met_fixer")
-> END

= waiting
KAITO: Kurier dalej oddycha, Seki. Podwórko za myjnią, za Placem Łokietka.
* [Już idę. #tone:leave]
    -> END
* [Co wiesz o moim wypadku? #tone:optional]
    SEKI: Co wiesz o moim wypadku?
    KAITO: Mniej, niż byś chciała. Więcej, niż powiem za darmo. Najpierw robota.
    -> END

= payday
KAITO: Słyszałem strzały. I ciszę po nich. Lubię taką ciszę.
KAITO: Coś ci się przypomniało, prawda? Widzę po oczach.
* [Pamiętam, jak się strzela. Nie pamiętam skąd. #tone:main]
    SEKI: Pamiętam, jak się strzela. Nie pamiętam skąd.
    KAITO: Mięśnie mają lepszą pamięć niż ludzie. Trzymaj się tego.
    ~ change_rep("fixers", 5)
* [Ile mi płacisz? #tone:main]
    SEKI: Ile mi płacisz?
    KAITO: Tyle, ile wart jest kurier Hebi. Wolisz gadać o pieniądzach niż o wspomnieniach? Zawodowiec. Podoba mi się.
- ~ change_rep("hebi", -15)
~ set_flag("reported_back")
KAITO: Przelew poszedł. Wróć jutro, będzie więcej.
{ has_flag("kaito_pistol"):
    KAITO: Minus pistolet. Mówiłem, że liczę.
}
KAITO: I jeszcze jedno, Seki. Ktoś już pytał o kobietę z wraku. Nie tylko ja się tobą interesuję.
-> END

= after
{
- contract_giver == "hana": -> busy_for_hana
- contract_state == "cleared": -> contract_payday
- contract_kind == "delivery": -> delivery_running
- contract_state == "active": -> contract_running
- else: -> contract_offer
}

= contract_offer
{ contracts_done == 0:
    KAITO: Hebi nie wybaczą ci kuriera. To znaczy, że będą się kręcić po Krakowskim. A ja mam klientów, którzy płacą za ciszę.
- else:
    KAITO: Hebi znowu wystawili ludzi na moją ulicę. Robota czeka, {alias}.
}
{
- hebi_stance == "hostile":
    KAITO: Hebi rozpuścili wieść, że strzelają do ciebie bez gadania. Omijaj zaułki, jeśli nie masz w nich roboty.
- hebi_stance == "friendly":
    KAITO: Podobno Hebi już do ciebie nie strzelają. Nie przyzwyczajaj się.
}
{ fixers_stance == "friendly":
    KAITO: Klienci o ciebie pytają. Dla swoich mam lepsze stawki.
}
{
- act2_ending == "kagami" && not has_flag("kaito_after_act2"):
    KAITO: Kagami zapłaciło za Rena co do złotówki. Nie pytam, jak się z tym czujesz.
    ~ set_flag("kaito_after_act2")
- (act2_ending == "street" || act2_ending == "hebi") && not has_flag("kaito_after_act2"):
    KAITO: Kagami zerwało ze mną umowę przez twój numer pod Alchemią. Dobrze, że Hebi i ulica płacą w gotówce.
    ~ set_flag("kaito_after_act2")
}
{ contracts_done >= 1 && not has_flag("met_hana"):
    KAITO: W Alchemii, w hali za Ratuszem, handluje Hana. Bierze ode mnie towar, a czasem szuka kogoś, kto umie strzelać.
}
-> contract_menu

// The choices alone: side questions come back here without repeating Kaito's opening lines.
= contract_menu
+ [Biorę robotę. #tone:main]
    SEKI: Biorę.
    ~ accept_contract()
    KAITO: Lokalizację wysłałem ci na optykę. Wróć, jak będzie po wszystkim.
    -> END
+ { contracts_done >= 1 } [Masz coś do przewiezienia? #tone:main]
    SEKI: Masz coś do przewiezienia?
    ~ offer_contract("delivery")
    KAITO: Chłodzone moduły dla Hany, na targ w Alchemii. Jak się nagrzeją, nikt za nie nie zapłaci.
    KAITO: Czas masz na optyce. Oddaj paczkę Hanie i wróć do mnie po pieniądze.
    -> END
+ [Gdzie tu się można podrasować? #tone:optional]
    SEKI: Gdzie tu się można podrasować?
    KAITO: Jeśli chcesz lepszego sprzętu, idź do doktora Mori. Klinika naprzeciwko baru. Bierze gotówkę i nie zadaje pytań.
    -> contract_menu
+ [Nie dziś. #tone:leave]
    KAITO: Twoja strata. Hebi nie biorą wolnego.
    -> END
// Unlocked by the "stół" memory (act I, m3-echo.ink).
* { has_memory("operating_table") } [Co wiesz o Kagami Biotech? #tone:lifepath]
    SEKI: Co wiesz o Kagami Biotech?
    KAITO: Kupują od ludzi wspomnienia i sprzedają je bogatym, którzy chcą coś przeżyć bez ryzyka.
    KAITO: Ich kurierzy dobrze zarabiają. Dopóki nie zaczną pytać, co wiozą.
    -> contract_menu

= contract_running
KAITO: Kontrakt dalej otwarty. Cel: {contract_site}.
{ contract_variation != "":
    KAITO: Jeszcze jedno, zanim pójdziesz. {contract_variation}
}
-> END

// Act II (m3-lustro.ink): the hook from a fixer job into the main thread.
= ren_job
KAITO: Siadaj, {alias}. Mam zlecenie, które ci się nie spodoba.
KAITO: Klient w czystych butach płaci pięć tysięcy za Rena Odagiri i walizkę chipów, którą trzyma. Może być żywy, może nie, byle z walizką.
{ choice_rooftop == "together":
    Pięć tysięcy. Prawie tyle, ile Kagami obiecało wam za tamten kurs.
}
KAITO: Posłuchaj, to ich wiadomość. Przyszła wczoraj.
Kaito puszcza nagranie. Mówi Ren, spokojnie i trochę za równo: przekazanie w nocy, na placu za Alchemią, przy targu.
KAITO: Twój chłopak sam się umawia z Kagami. Albo ktoś mówi jego głosem.
* [Nie poluję na Rena. #tone:main]
    ~ choice_job = "refused"
    ~ story_choice("job", "refused")
    SEKI: Nie poluję na Rena. Znajdź sobie kogoś innego.
    KAITO: Znajdę. Kagami też znajdzie. Ich człowiek, Kurosawa, czeka dziś w pasażu pod frontem Alchemii.
    ~ change_rep("fixers", -3)
* [Biorę. Chcę zobaczyć tego klienta. #tone:main]
    ~ choice_job = "taken"
    ~ story_choice("job", "taken")
    SEKI: Biorę. Chcę zobaczyć tego klienta.
    KAITO: Rozsądnie. Nazywa się Kurosawa i czeka w pasażu pod frontem Alchemii. Tylko nie rób z tego wojny, to mój klient.
    ~ change_rep("fixers", 3)
- ~ set_flag("kagami_job")
-> END

= delivery_running
KAITO: Moduły miały już być u Hany. Targ w Alchemii, w dół Lubartowskiej od Placu Łokietka.
{ contract_time_left > 0:
    KAITO: Zostało ci {contract_time_left} s. Nie stój tu.
}
{ contract_variation != "":
    KAITO: I pamiętaj. {contract_variation}
}
-> END

= busy_for_hana
KAITO: Słyszałem, że robisz coś dla Hany. Skończ u niej, potem pogadamy.
-> END

= contract_payday
{ contract_kind == "delivery":
    KAITO: Hana pisze, że moduły doszły zimne. Tak ma wyglądać każdy kurs.
- else:
    KAITO: Czysta robota. Klienci są zadowoleni, a ja razem z nimi.
}
~ complete_contract()
{ quest_step == "echo_contract":
    KAITO: Hej. Gdzie odpłynęłaś? Patrzysz przeze mnie jak przez szybę.
}
{ contracts_done >= 2:
    KAITO: Zaczynasz mieć opinię, Seki. Ludzie pytają o kobietę z wraku, która nie chybia.
}
-> contract_offer

=== ume ===
{
- civilians_tier == "hostile":
    UME: Nie podchodź do mnie. Widziałam, co robisz na tej ulicy.
    -> END
- civilians_tier == "wary":
    UME: A, to ty. Ludzie o tobie gadają, dziecko. Nie wiem, w co wierzyć.
}
// After 23:00 she stands in her doorway (daily schedule, ADR-0017).
{ game_hour >= 23 || game_hour < 6:
    UME: Nie śpisz, dziecko? Ja też nie. W moim wieku noc jest za długa.
}
{ quest_step == "ren_trail":
    -> ren_trail
}
// Act III (ADR-0095, m3-zrodlo.ink): after the "street" ending the trail to the Castle starts with her.
{ quest_step == "source_lead" && act2_ending == "street":
    -> zrodlo_ume
}
{ act2_ending == "street" && not has_flag("ume_archive"):
    UME: Pani Sato dostała chip z głosem męża. Słucha go co wieczór przy otwartym oknie.
    UME: Nie wiem, czy to jej pomaga. Ale przynajmniej ten głos należy do niej.
    ~ set_flag("ume_archive")
    -> END
}
{ has_flag("ume_memory"):
    UME: Uważaj na siebie na dachach, dziecko. Tak jak kiedyś.
    { has_memory("courier_case") && not has_flag("ume_ren"):
        -> ren
    }
    -> END
}
UME: Widziałam, jak cię wyciągali z tego auta. Myślałam, że już po tobie.
{ quest_step == "find_fixer":
    UME: Kaito przesiedział całą noc u doktora Mori, przy twoim fotelu. Teraz czeka na ciebie w Neon Koi, po drugiej stronie deptaka.
}
* [Znałaś mnie wcześniej? #tone:main]
    SEKI: Znałaś mnie wcześniej?
    UME: Każdy cię tu znał. Biegałaś po dachach z tym chłopakiem od Hebi, aż zrobiło się o was głośno.
    UME: Potem zniknęłaś na dwa lata. Aż do wczoraj.
    Przez moment czujesz deszcz na twarzy i krawędź dachu pod stopami.
    ~ unlock_memory("street_runner")
    ~ change_rep("civilians", 5)
    ~ set_flag("ume_memory")
    -> END
* [Muszę iść. #tone:leave]
    -> END
* { has_memory("courier_case") && not has_flag("ume_ren") } [Pamiętasz Rena? #tone:lifepath]
    -> ren_talk

// Unlocked by the "walizka" memory (act I, m3-echo.ink).
= ren
+ [Pamiętasz Rena? #tone:lifepath]
    -> ren_talk
+ [Muszę iść. #tone:leave]
    -> END

// Act II (m3-lustro.ink): Ren is back and hiding.
= ren_trail
{ story_ending == "aya":
    UME: Słyszałaś go, prawda? Masz to wypisane na twarzy.
- else:
    UME: Szukasz kogoś. Widzę, jak patrzysz po dachach.
}
+ [Gdzie znajdę Rena Odagiri? #tone:main]
    SEKI: Gdzie znajdę Rena Odagiri?
    UME: Wrócił tydzień temu. Chudy, zarośnięty, nie przypomina tego chłopaka sprzed dwóch lat.
    UME: Śpi na dachu szklanego pawilonu na rogu Alchemii. Wchodzi się drabiną od zaplecza.
    { has_flag("ume_ren"):
        UME: Mówiłam ci, że szukał cię pół roku. Teraz to on się ukrywa.
    }
    ~ set_flag("ren_trail")
    ~ change_rep("civilians", 2)
    -> END
+ [Nieważne. #tone:leave]
    UME: Jak zechcesz pogadać, wiesz, gdzie stoję.
    -> END

= ren_talk
SEKI: Pamiętasz chłopaka imieniem Ren? Widzę go we wspomnieniach. Woziliśmy coś razem.
UME: Ren Odagiri, ten od Hebi, z którym biegałaś po dachach. Szukał cię, kiedy zniknęłaś. Pół roku pytał o ciebie każdego na tej ulicy.
UME: Potem przyszli ludzie w czystych butach i też o ciebie pytali. Od tamtej pory nikt Rena nie widział.
~ set_flag("ume_ren")
~ change_rep("civilians", 3)
-> END

// Neon Koi (ADR-0038): the barman behind the counter and the regulars at the tables.
=== koi_barman ===
{ quest_step == "find_fixer":
    BARMAN: Kaito? Siedzi przy ladzie. Całą noc go nie było, czekał u Moriego na jakąś dziewczynę z wraku. Chyba na ciebie.
    -> END
}
BARMAN: Neon Koi. Pijesz albo słuchasz, oba się liczą.
{ hebi_stance == "hostile":
    BARMAN: I nie strzelaj tu do Hebi. Sprzątam po nich częściej niż po klientach.
}
* [Co polecasz? #tone:optional]
    SEKI: Co polecasz?
    BARMAN: Syntetyczną sake. Smakuje jak prawdziwa, jeśli nigdy nie piłaś prawdziwej.
    -> END
* [Nic, dzięki. #tone:leave]
    -> END

=== koi_regular ===
{
- civilians_tier == "hostile":
    BYWALEC: Odsuń się. Słyszałem, co robisz na tej ulicy.
    -> END
- civilians_tier == "wary":
    BYWALEC: Słyszałem o tobie. Pij, jak chcesz, byle nie koło mnie.
}
{ has_flag("reported_back"):
    BYWALEC: To ty zdjęłaś tego kuriera spod myjni? Postawiłbym ci drinka, ale Hebi mają tu uszy.
- else:
    BYWALEC: Jukebox gra trzy kawałki na krzyż i przyśpiewkę Motoru. Ta ostatnia jest najgłośniejsza, zwłaszcza po meczu.
}
-> END
