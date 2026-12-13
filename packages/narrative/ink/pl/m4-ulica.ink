// Seki Senshi, ADR-0026: the people of Stare Miasto (ex Ulica Kanałowa, ADR-0042) and the market stalls in Alchemia (ADR-0063).
// Small talk with a pinch of rumour: each knot has one question that points at a find or a job
// (the bag behind the dumpster, the bag before the Arkady at Alchemia, the Hebi under the Grodzka footbridge).
// No knot pays or hands out items; trade goes through the shop panel, the rest through flags.

// Hideo, a clerk from the Tessen office on the Bystrzyca. Down Grodzka, under the footbridge, to the Tessen bus; back to SAKE at night.
=== hideo ===
{
- civilians_tier == "hostile":
    HIDEO: Nie mam przy sobie pieniędzy. Naprawdę. Proszę iść dalej.
    -> END
- civilians_tier == "wary":
    HIDEO: Aha. To ty. Mów, czego chcesz, i daj mi iść.
}
{
- game_hour >= 2 && game_hour < 7:
    HIDEO: Za cztery godziny autobus, za pięć zmiana. Nie warto się kłaść, a i tak się kładę.
- game_hour >= 7 && game_hour < 19:
    HIDEO: Przepraszam, spieszę się. Zmiana w biurze Tessen zaczyna się wtedy, kiedy kierownik tak powie.
- else:
    HIDEO: Pod SAKE nalewają do pełna i nikt nie pyta, jak minął dzień. Trybunał po drugiej stronie Rynku też nie pyta. Dlatego tu stoję.
}
-> talk

= talk
+ [Co robisz w Tessen? #tone:optional]
    SEKI: Co robisz w Tessen?
    HIDEO: Liczę kontenery, których nie ma. Wpisuję je do systemu, a potem wypisuję. Płacą za to, żebym nie pamiętał.
    -> talk
+ { not has_flag("hideo_bridge") } [Czemu chodzisz Grodzką, pod kładką? #tone:optional]
    SEKI: Czemu chodzisz Grodzką, pod kładką?
    ~ set_flag("hideo_bridge")
    HIDEO: Bo tak najkrócej do autobusu. Pod kładką stoją Hebi i liczą ludziom portfele, więc idę środkiem i patrzę w bruk.
    HIDEO: Kaito podobno płaci za takich, co tam handlują. Ja tylko mówię, co widzę.
    -> talk
// The side job "Wierni hologramu" (ADR-0108, `sq-hologram.ink`).
+ { has_flag("quest_start:sq_faithful_hologram") && not has_flag("faithful_warrant") } [Tessen wyłącza hologram na farze? #tone:main]
    -> faithful_hideo.warrant
+ { has_flag("faithful_plan_keep") && not has_flag("faithful_kept") } [W sprawie pozwolenia dla fary. #tone:main]
    -> faithful_hideo.permit
+ { has_flag("faithful_plan_hand") && not has_flag("faithful_surrendered") } [Mam projektor z fary. #tone:main]
    -> faithful_hideo.projector
+ [Trzymaj się. #tone:leave]
    SEKI: Trzymaj się.
    HIDEO: Poręczy. Codziennie rano i codziennie wieczorem.
    -> END

// Tetsu keeps DENKI, the electronics shop on the north kerb.
=== tetsu ===
{
- civilians_tier == "hostile":
    TETSU: Roleta w dół. Dla ciebie DENKI jest zamknięte.
    -> END
- civilians_tier == "wary":
    TETSU: Obsłużę cię. Uśmiechać się przy tym nie będę.
}
{ not has_flag("met_tetsu"):
    TETSU: Tetsu, DENKI. Naprawiam wszystko, co ma baterię. Ludzi nie, to do Mori.
    ~ set_flag("met_tetsu")
- else:
    TETSU: Znowu ty. Szumi ci jeszcze w głowie? Pytam o implanty, nie o życie.
}
-> talk

= talk
+ [Co słychać na ulicy? #tone:optional]
    SEKI: Co słychać na ulicy?
    { game_hour >= 20 || game_hour < 5:
        TETSU: Pod kładką znowu handlują. Hebi z Hebi, chipy za gotówkę. Kaito płaci za takie wieści, ja oddaję je taniej.
    - else:
        TETSU: Za dnia nic, tylko wycieczki do Archikatedry. Stare Miasto budzi się dopiero po zmroku, jak Mei zapali KARAOKE.
    }
    -> talk
+ { not has_flag("tetsu_alley") } [Coś ciekawego w okolicy? #tone:optional]
    SEKI: Coś ciekawego w okolicy?
    ~ set_flag("tetsu_alley")
    TETSU: Kontener na śmieci pod Bramą Krakowską, od strony deptaka. Kurierzy Hebi chowają tam za nim torby, kiedy ktoś ich goni.
    TETSU: Nie zawsze po nie wracają. Ja nic nie mówiłem.
    -> talk
+ [Na razie. #tone:leave]
    TETSU: Jak coś zacznie iskrzyć, wiesz, gdzie mnie szukać.
    -> END

// Mei sings at KARAOKE from eight in the evening to four in the morning.
=== mei ===
{
- civilians_tier == "hostile":
    MEI: Szukaj towarzystwa gdzie indziej.
    -> END
- civilians_tier == "wary":
    MEI: Znowu ty. Dobra, mów, ale ręce trzymaj na widoku.
}
{ game_hour >= 20 || game_hour < 4:
    MEI: Przerwa między zestawami. Trzy piosenki o złamanym sercu i jedna o pociągu, bo szef tak lubi.
- else:
    MEI: KARAOKE otwieramy o ósmej wieczorem. Teraz jestem tylko dziewczyną, która nie może zasnąć.
}
-> talk

= talk
+ [Śpiewasz tu co noc? #tone:optional]
    SEKI: Śpiewasz tu co noc?
    MEI: Od trzech lat. Wcześniej śpiewałam za drobne w lochach Trasy Podziemnej. Akustyka lepsza, tylko turyści gorsi.
    -> talk
+ { not has_flag("mei_song") } [Zaśpiewasz coś dla mnie? #tone:optional]
    SEKI: Zaśpiewasz coś dla mnie?
    ~ set_flag("mei_song")
    Mei nuci pod nosem kilka taktów. Melodia brzmi znajomo, choć nie wiesz skąd.
    MEI: Stara piosenka z dachów. Patrzysz, jakbyś ją kiedyś znała. Może znałaś.
    -> talk
+ [Dobranoc. #tone:leave]
    MEI: Dobranoc to się mówi rano. Ale niech będzie.
    -> END

// Sachiko keeps the kiosk in Alchemia's food hall (P3, ADR-0093 O3). She sees everyone who comes in.
=== sachiko ===
{
- civilians_tier == "hostile":
    SACHIKO: Gazet nie ma, papierosów nie ma, dla ciebie niczego nie ma.
    -> END
- civilians_tier == "wary":
    SACHIKO: Słyszę o tobie różne rzeczy, złotko. Żadnej dobrej.
}
{ time_of_day == "night":
    SACHIKO: Kiosk nocny, kochana. Gazety z wczoraj, papierosy z jutra.
- else:
    SACHIKO: Gazety, karty do automatów, zapalniczki, wczorajsze cebularze. Ramen jest dalej, u Fumiko, ale dopiero od czwartej. Po zapiekanki idź pod Bramę, na górę.
}
-> talk

= talk
+ [Co słychać na targu? #tone:optional]
    SEKI: Co słychać na targu?
    { hebi_stance == "hostile":
        SACHIKO: Hebi o tobie mówią. Nie po imieniu, raczej przekleństwami. Uważaj na dolnym placu, pod Arkadami.
    - else:
        SACHIKO: Hana ma nowy towar, Oyaji stare ceny, a Hebi te same twarze. Nic się tu nie zmienia.
    }
    -> talk
+ { not has_flag("sachiko_car") } [Widziałaś tu coś dziwnego? #tone:optional]
    SEKI: Widziałaś tu coś dziwnego?
    ~ set_flag("sachiko_car")
    SACHIKO: Przed Arkadami, na dolnym placu, leży torba. Ktoś ją zostawił w noc blokady i już po nią nie wrócił.
    SACHIKO: Do środka nikt nie zaglądał. Przynajmniej nikt, kto by się przyznał.
    -> talk
+ [Dzięki za wszystko. #tone:leave]
    SEKI: Dzięki za wszystko.
    SACHIKO: Nie dziękuj. Następnym razem coś kup.
    -> END

// Goro sells umbrellas from his unit in the food hall, open 10:00 to midnight like the hall (FOODHALL_HOURS, schedules.ts).
=== goro ===
{
- civilians_tier == "hostile":
    GORO: Parasola dla ciebie nie mam. Moknij.
    -> END
- civilians_tier == "wary":
    GORO: Parasole sprzedaję każdemu. Przyjaźń już nie.
}
{ game_hour >= 10:
    GORO: Parasole, kurtki przeciwdeszczowe, folia na implanty. Tu pada nawet wtedy, kiedy nie pada.
- else:
    GORO: Stragan zamknięty, ale ja nie śpię. Pilnuję, żeby nikt nie pożyczył sobie markizy.
}
-> talk

= talk
+ [Dobrze idzie interes? #tone:optional]
    SEKI: Dobrze idzie interes?
    GORO: Jak pada, sprzedaję. Jak nie pada, opowiadam, że zaraz lunie. W tym mieście zawsze mam rację.
    -> talk
+ { not has_flag("goro_oyaji") } [Długo znasz Oyajiego? #tone:optional]
    SEKI: Długo znasz Oyajiego?
    ~ set_flag("goro_oyaji")
    GORO: Trzydzieści lat handlujemy obok siebie, pod wiaduktem, a teraz tu, w Alchemii. On naprawia, ja sprzedaję, obaj płacimy Hebi. Sąsiedzka przyjaźń.
    -> talk
+ [Muszę lecieć. #tone:leave]
    GORO: Weź parasol następnym razem. Mówię poważnie.
    -> END

// Kenta fries okonomiyaki at the second stall of Alchemia.
=== kenta ===
{
- civilians_tier == "hostile":
    KENTA: Płyta jest gorąca, a ja mam łopatkę. Lepiej idź.
    -> END
- civilians_tier == "wary":
    KENTA: Zamawiaj i odsuń się od płyty. Ludzie patrzą.
}
KENTA: Okonomiyaki! Kapusta, ciasto, sos i co tylko chcesz. Z mięsem drożej, bo mięso jest prawie prawdziwe.
-> talk

= talk
+ [Prawie prawdziwe? #tone:optional]
    SEKI: Prawie prawdziwe?
    KENTA: Prawdziwie jakieś. Ja nie pytam dostawcy, dostawca nie pyta mnie.
    -> talk
+ { not has_flag("kenta_overpass") } [Co jest na dachu? #tone:optional]
    SEKI: Co jest na dachu?
    ~ set_flag("kenta_overpass")
    KENTA: Wiatr, szkło i taras, którego nikt nie wynajmuje. Winda za halą jeszcze jeździ, jak się mocno naciśnie.
    KENTA: Ludzie wjeżdżają, żeby popatrzeć na Ratusz i Stare Miasto. Albo żeby czegoś poszukać.
    -> talk
+ [Innym razem. #tone:leave]
    KENTA: Płyta będzie gorąca. Zawsze jest.
    -> END

// Fumiko's ramen stall, the market's food shop: 16:00 to 4:00. The talk opens first, the shop
// panel is one of its lines (`open_shop`). The rest of the day the schedule swaps in `fumiko_closed`.
=== fumiko ===
{
- civilians_tier == "hostile":
    FUMIKO: Zjesz gdzie indziej. U mnie siadają ludzie, którzy nie strzelają przy jedzeniu.
    -> wares
- civilians_tier == "wary":
    FUMIKO: Siadaj na końcu lady. I bez hałasu.
}
{ not has_flag("met_fumiko"):
    FUMIKO: Fumiko. Ramen od czwartej po południu do czwartej rano. Kto je u mnie, ten nie choruje. Prawie nikt.
    ~ set_flag("met_fumiko")
}
{ civilians_stance == "friendly":
    FUMIKO: Siadaj, siadaj. Dla ciebie dolewka bulionu gratis, tylko nie mów nikomu na targu.
- else:
    FUMIKO: Tonkotsu albo yakitori. Innego menu nie ma i nie będzie.
}
-> talk

= talk
+ [Ramen naprawdę leczy? #tone:optional]
    SEKI: Ramen naprawdę leczy?
    FUMIKO: Głód i zmęczenie. Na kule weź apteczkę od Mori. Moim się nie opatrzysz w biegu, trzeba usiąść i zjeść.
    -> talk
+ { not has_flag("fumiko_night") } [Czemu otwierasz dopiero po południu? #tone:optional]
    SEKI: Czemu otwierasz dopiero po południu?
    ~ set_flag("fumiko_night")
    FUMIKO: Za dnia ludzie jedzą w biurach, a w nocy ci, którzy biur nie mają. Ci drudzy płacą gotówką i mniej narzekają.
    -> talk
+ [Poproszę miskę. #tone:main]
    ~ open_shop("yatai")
    -> END
+ [Wrócę głodna. #tone:leave]
    SEKI: Wrócę głodna.
    FUMIKO: Wszyscy wracają. Garnek stoi do czwartej rano.
    -> END

// A hostile street still trades on worse terms (ADR-0070): only the counter and the way out.
= wares
+ [To tylko na wynos. #tone:main]
    ~ open_shop("yatai")
    -> END
+ [Już idę. #tone:leave]
    -> END

=== fumiko_closed ===
{
- civilians_tier == "hostile":
    FUMIKO: Zamknięte. I wieczorem też nie wracaj.
    -> END
- civilians_tier == "wary":
    FUMIKO: Znowu ty. Zamknięte, tak czy inaczej.
}
FUMIKO: Garnek wystygł, palnik zimny. Otwieram o czwartej po południu.
{ game_hour >= 4 && game_hour < 8:
    FUMIKO: Jestem po nocy na nogach. Daj mi chwilę spokoju, dobrze?
}
-> END
