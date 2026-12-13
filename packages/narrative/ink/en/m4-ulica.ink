// Seki Senshi, ADR-0026: the people of Stare Miasto (ex Ulica Kanałowa, ADR-0042) and the market stalls in Alchemia (ADR-0063).
// Small talk with a pinch of rumour: each knot has one question that points at a find or a job
// (the bag behind the dumpster, the bag before the Arkady at Alchemia, the Hebi under the Grodzka footbridge).
// No knot pays or hands out items; trade goes through the shop panel, the rest through flags.

// Hideo, a clerk from the Tessen office on the Bystrzyca. Down Grodzka, under the footbridge, to the Tessen bus; back to SAKE at night.
=== hideo ===
{
- civilians_tier == "hostile":
    HIDEO: I don't have any money on me. Really. Please keep walking.
    -> END
- civilians_tier == "wary":
    HIDEO: Oh. It's you. Say what you want and let me go.
}
{
- game_hour >= 2 && game_hour < 7:
    HIDEO: Bus in four hours, shift in five. Not worth lying down, and I lie down anyway.
- game_hour >= 7 && game_hour < 19:
    HIDEO: Sorry, I'm in a hurry. A shift at the Tessen office starts whenever the manager says so.
- else:
    HIDEO: At SAKE they pour to the brim and nobody asks how your day went. The Trybunał across the Rynek doesn't ask either. That's why I stand here.
}
-> talk

= talk
+ [What do you do at Tessen? #tone:optional]
    SEKI: What do you do at Tessen?
    HIDEO: I count containers that don't exist. I log them into the system, then I log them out. They pay me to forget.
    -> talk
+ { not has_flag("hideo_bridge") } [Why walk Grodzka, under the footbridge? #tone:optional]
    SEKI: Why do you walk down Grodzka, under the footbridge?
    ~ set_flag("hideo_bridge")
    HIDEO: Because it's the shortest way to the bus. The Hebi stand under the footbridge counting people's wallets, so I keep to the middle and look at the cobbles.
    HIDEO: Kaito supposedly pays for the ones dealing down there. I'm just saying what I see.
    -> talk
// The side job "Wierni hologramu" (ADR-0108, `sq-hologram.ink`).
+ { has_flag("quest_start:sq_faithful_hologram") && not has_flag("faithful_warrant") } [Tessen is switching off the hologram at the fara? #tone:main]
    -> faithful_hideo.warrant
+ { has_flag("faithful_plan_keep") && not has_flag("faithful_kept") } [About the fara's permit. #tone:main]
    -> faithful_hideo.permit
+ { has_flag("faithful_plan_hand") && not has_flag("faithful_surrendered") } [I've got the fara's projector. #tone:main]
    -> faithful_hideo.projector
+ [Take care. #tone:leave]
    SEKI: Take care.
    HIDEO: Of the handrail. Every morning and every evening.
    -> END

// Tetsu keeps DENKI, the electronics shop on the north kerb.
=== tetsu ===
{
- civilians_tier == "hostile":
    TETSU: Shutter's down. For you, DENKI is closed.
    -> END
- civilians_tier == "wary":
    TETSU: I'll serve you. I won't smile while I do it.
}
{ not has_flag("met_tetsu"):
    TETSU: Tetsu, DENKI. I fix anything with a battery. Not people, that's Mori.
    ~ set_flag("met_tetsu")
- else:
    TETSU: You again. Still buzzing in your head? I mean the implants, not your life.
}
-> talk

= talk
+ [What's the word on the street? #tone:optional]
    SEKI: What's the word on the street?
    { game_hour >= 20 || game_hour < 5:
        TETSU: They're dealing under the footbridge again. Hebi to Hebi, chips for cash. Kaito pays for news like that, I give it away cheaper.
    - else:
        TETSU: By day, nothing, just tours to the Archikatedra. Stare Miasto only wakes up after dark, when Mei lights up KARAOKE.
    }
    -> talk
+ { not has_flag("tetsu_alley") } [Anything interesting nearby? #tone:optional]
    SEKI: Anything interesting around here?
    ~ set_flag("tetsu_alley")
    TETSU: The dumpster under Brama Krakowska, on the promenade side. Hebi couriers stash bags behind it when someone's on their tail.
    TETSU: They don't always come back for them. You didn't hear it from me.
    -> talk
+ [See you. #tone:leave]
    TETSU: If anything starts sparking, you know where to find me.
    -> END

// Mei sings at KARAOKE from eight in the evening to four in the morning.
=== mei ===
{
- civilians_tier == "hostile":
    MEI: Go find company somewhere else.
    -> END
- civilians_tier == "wary":
    MEI: You again. Fine, talk, but keep your hands where I can see them.
}
{ game_hour >= 20 || game_hour < 4:
    MEI: Break between sets. Three songs about broken hearts and one about a train, because the boss likes it.
- else:
    MEI: KARAOKE opens at eight in the evening. Right now I'm just a girl who can't sleep.
}
-> talk

= talk
+ [You sing here every night? #tone:optional]
    SEKI: You sing here every night?
    MEI: Three years now. Before that I sang for spare change in the Trasa Podziemna vaults. Better acoustics, worse tourists.
    -> talk
+ { not has_flag("mei_song") } [Sing something for me? #tone:optional]
    SEKI: Will you sing something for me?
    ~ set_flag("mei_song")
    Mei hums a few bars under her breath. The tune sounds familiar, though you don't know from where.
    MEI: An old song from the rooftops. You look like you used to know it. Maybe you did.
    -> talk
+ [Good night. #tone:leave]
    MEI: You say good night in the morning. But fine.
    -> END

// Sachiko keeps the kiosk in Alchemia's food hall (P3, ADR-0093 O3). She sees everyone who comes in.
=== sachiko ===
{
- civilians_tier == "hostile":
    SACHIKO: No papers, no cigarettes, nothing for you.
    -> END
- civilians_tier == "wary":
    SACHIKO: I hear things about you, sweetheart. None of them good.
}
{ time_of_day == "night":
    SACHIKO: Night kiosk, sweetheart. Yesterday's papers, tomorrow's cigarettes.
- else:
    SACHIKO: Papers, slot cards, lighters, yesterday's cebularze. Ramen's further on, at Fumiko's, but not till four. For zapiekanki, go up by the Brama.
}
-> talk

= talk
+ [What's new at the market? #tone:optional]
    SEKI: What's new at the market?
    { hebi_stance == "hostile":
        SACHIKO: The Hebi talk about you. Not by name, more in curses. Watch yourself on the lower square, by the arcades.
    - else:
        SACHIKO: Hana's got new stock, Oyaji old prices, and the Hebi the same faces. Nothing ever changes here.
    }
    -> talk
+ { not has_flag("sachiko_car") } [Seen anything odd here? #tone:optional]
    SEKI: Have you seen anything strange around here?
    ~ set_flag("sachiko_car")
    SACHIKO: There's a bag in front of the arcades, on the lower square. Someone left it the night of the blockade and never came back for it.
    SACHIKO: Nobody's looked inside. At least nobody who'd admit it.
    -> talk
+ [Thanks for everything. #tone:leave]
    SEKI: Thanks for everything.
    SACHIKO: Don't thank me. Buy something next time.
    -> END

// Goro sells umbrellas from his unit in the food hall, open 10:00 to midnight like the hall (FOODHALL_HOURS, schedules.ts).
=== goro ===
{
- civilians_tier == "hostile":
    GORO: No umbrella for you. Get wet.
    -> END
- civilians_tier == "wary":
    GORO: I sell umbrellas to everyone. Friendship, not so much.
}
{ game_hour >= 10:
    GORO: Umbrellas, rain jackets, implant wrap. Here it rains even when it doesn't.
- else:
    GORO: The stall's closed, but I'm not asleep. Making sure nobody borrows my awning.
}
-> talk

= talk
+ [Business good? #tone:optional]
    SEKI: Business good?
    GORO: When it rains, I sell. When it doesn't, I tell people it's about to pour. In this city I'm always right.
    -> talk
+ { not has_flag("goro_oyaji") } [Known Oyaji long? #tone:optional]
    SEKI: Have you known Oyaji long?
    ~ set_flag("goro_oyaji")
    GORO: Thirty years we've traded side by side, under the viaduct and now here in Alchemia. He fixes, I sell, we both pay the Hebi. Neighborly friendship.
    -> talk
+ [Gotta run. #tone:leave]
    GORO: Take an umbrella next time. I mean it.
    -> END

// Kenta fries okonomiyaki at the second stall of Alchemia.
=== kenta ===
{
- civilians_tier == "hostile":
    KENTA: The griddle's hot, and I've got a spatula. Better move along.
    -> END
- civilians_tier == "wary":
    KENTA: Order and step back from the griddle. People are watching.
}
KENTA: Okonomiyaki! Cabbage, batter, sauce and whatever you like. Meat costs extra, because the meat's almost real.
-> talk

= talk
+ [Almost real? #tone:optional]
    SEKI: Almost real?
    KENTA: Really something. I don't ask the supplier, the supplier doesn't ask me.
    -> talk
+ { not has_flag("kenta_overpass") } [What's up on the roof? #tone:optional]
    SEKI: What's up on the roof?
    ~ set_flag("kenta_overpass")
    KENTA: Wind, glass and a terrace nobody rents. The lift behind the hall still runs, if you press hard enough.
    KENTA: People ride up to look at the Ratusz and Stare Miasto. Or to look for something.
    -> talk
+ [Some other time. #tone:leave]
    KENTA: The griddle will be hot. It always is.
    -> END

// Fumiko's ramen stall, the market's food shop: 16:00 to 4:00. The talk opens first, the shop
// panel is one of its lines (`open_shop`). The rest of the day the schedule swaps in `fumiko_closed`.
=== fumiko ===
{
- civilians_tier == "hostile":
    FUMIKO: Eat somewhere else. My seats are for people who don't shoot at dinner.
    -> wares
- civilians_tier == "wary":
    FUMIKO: Sit at the end of the counter. And keep it quiet.
}
{ not has_flag("met_fumiko"):
    FUMIKO: Fumiko. Ramen from four in the afternoon to four in the morning. Whoever eats here doesn't get sick. Almost nobody.
    ~ set_flag("met_fumiko")
}
{ civilians_stance == "friendly":
    FUMIKO: Sit, sit. Free broth refill for you, just don't tell anyone at the market.
- else:
    FUMIKO: Tonkotsu or yakitori. There's no other menu and there won't be.
}
-> talk

= talk
+ [Does ramen really heal? #tone:optional]
    SEKI: Does ramen really heal?
    FUMIKO: Hunger and tiredness. For bullets, get a medkit from Mori. You can't patch up with mine on the run, you have to sit down and eat.
    -> talk
+ { not has_flag("fumiko_night") } [Why open so late? #tone:optional]
    SEKI: Why don't you open until the afternoon?
    ~ set_flag("fumiko_night")
    FUMIKO: By day people eat at their offices, at night it's the ones with no offices. The second kind pay cash and complain less.
    -> talk
+ [A bowl, please. #tone:main]
    ~ open_shop("yatai")
    -> END
+ [I'll be back hungry. #tone:leave]
    SEKI: I'll be back hungry.
    FUMIKO: Everyone comes back. The pot's on till four in the morning.
    -> END

// A hostile street still trades on worse terms (ADR-0070): only the counter and the way out.
= wares
+ [Takeaway, then. #tone:main]
    ~ open_shop("yatai")
    -> END
+ [I'm going. #tone:leave]
    -> END

=== fumiko_closed ===
{
- civilians_tier == "hostile":
    FUMIKO: Closed. And don't come back this evening either.
    -> END
- civilians_tier == "wary":
    FUMIKO: You again. Closed, either way.
}
FUMIKO: The pot's gone cold, the burner too. I open at four in the afternoon.
{ game_hour >= 4 && game_hour < 8:
    FUMIKO: I've been on my feet all night. Give me a moment's peace, all right?
}
-> END
