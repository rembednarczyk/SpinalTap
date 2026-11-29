// Seki Senshi, side job "Wierni hologramu" (ADR-0108): Setsuko the sexton and the kid Nao keep the hologram of
// St Michael's running over the fara's foundations on Plac po Farze. Tessen sends Hideo with a shutdown order, Kagami
// wants the church's scan. The job's flags (quest_step is the main thread's): faithful_warrant (Hideo),
// faithful_offer (Kurosawa), faithful_plan_keep or faithful_plan_hand (by the projector), and the endings
// faithful_kept (with faithful_forged or faithful_bribed), faithful_sold, faithful_surrendered.

// Hideo takes paper and parcels only after dark, at SAKE or in his doorway on Bramowa, far from the fara.
=== function night_paper() ===
~ return game_hour >= 21 || game_hour < 8

// Setsuko in the chancel at night, in the west bay by day.
=== setsuko ===
{
- has_flag("faithful_kept"): -> kept
- has_flag("faithful_sold"): -> sold
- has_flag("quest_start:sq_faithful_hologram"): -> waiting
}
{ game_hour >= 20 || game_hour < 6:
    SETSUKO: Mind your feet, child. You are standing where the altar was. Two hundred years of nothing, and I still sweep it.
- else:
    SETSUKO: By day the light is too strong for him. The church, I mean. After dark he comes back.
}
-> ask

= ask
+ [What church? #tone:optional]
    SEKI: What church? There's a low wall and a lot of light.
    SETSUKO: St Michael's. The town's first parish inside the walls. They pulled it down in the eighteen-forties and built the stones into other houses.
    SETSUKO: Nao and I put it back every night. Light only, from one projector. Lighter than stone, and it needs no bishop.
    -> ask
+ [You look worried. #tone:main]
    SEKI: You look worried.
    SETSUKO: Tessen wrote. The projection permit has run out, and the office sends a clerk with a shutdown order. Hideo, a gentle boy who drinks.
    SETSUKO: And yesterday a man from Kagami came, in a coat that costs more than this square. He wants the scan from the projector. Every stone of the church, for their archive.
    SETSUKO: I am eighty-one. I cannot argue with Tessen and Kagami in one week. Will you help us?
    ++ [I'll talk to the clerk. #tone:main]
        ~ start_quest("sq_faithful_hologram")
        SEKI: I'll talk to your clerk first. Then we'll see about the coat.
        SETSUKO: God keep you. Or whoever keeps people like you. Hideo drinks at SAKE on the Rynek at night, and walks Grodzka to the bus by day.
        -> END
    ++ [Not my church. #tone:leave]
        SEKI: Not my church, not my fight.
        SETSUKO: It was nobody's church for two hundred years. It managed.
        -> END
+ [Good night. #tone:leave]
    SEKI: Good night.
    SETSUKO: Light a candle on your way, if you pass one.
    -> END

= waiting
{
- has_flag("faithful_plan_hand"):
    SETSUKO: Nao says you took the projector. I asked you for help, not for obedience. It is your choice.
    SETSUKO: Only tell Hideo to carry it gently.
- has_flag("faithful_plan_keep"):
    SETSUKO: Take the envelope from the collection, in case Nao's paper is not enough. Three hundred and twelve eddies and a button.
    ~ set_flag("faithful_envelope")
- has_flag("faithful_offer"):
    SETSUKO: So the man in the coat found you too. Talk to Nao, by the projector. The church is more hers than mine.
- has_flag("faithful_warrant"):
    SETSUKO: Hideo showed you the order? Three nights. It stood for five hundred years, and they give it three nights.
- else:
    SETSUKO: Hideo drinks at SAKE on the Rynek at night. By day he walks Grodzka to the bus, looking at the cobbles.
}
-> END

= kept
{ game_hour >= 20 || game_hour < 6:
    SETSUKO: Look how many came. I lit one candle the first night. Now I buy them by the crate.
- else:
    SETSUKO: They come back every night now. People who never set foot in a church. Light is easier to believe in.
}
-> END

= sold
SETSUKO: The walls are dark again. I knew where every window was. Now I have to remember them myself.
SETSUKO: Kagami has the church. In a drawer, between other people's childhoods.
-> END

// Nao by the projector from six in the evening, asleep in the west bay by day; on the terrace once it is gone.
=== nao ===
{
- has_flag("faithful_sold") || has_flag("faithful_surrendered"): -> after
- has_flag("faithful_kept"): -> kept
- has_flag("faithful_plan_keep") || has_flag("faithful_plan_hand"): -> waiting
- has_flag("faithful_offer"): -> choice
- has_flag("quest_start:sq_faithful_hologram"): -> busy
}
{ game_hour >= 18 || game_hour < 4:
    NAO: Don't stand in the beam. You're casting a shadow on the nave, and the nave is my best work.
- else:
    NAO: Day shift is sleep. Come back after dark, the church comes on at six.
}
-> END

= busy
NAO: Setsuko said she sent you. Talk to the Tessen clerk and to the Kagami guy, then come back. The projector isn't going anywhere. Yet.
-> END

= choice
NAO: So. Tessen wants the projector off and handed in. Kagami wants what's inside it. Setsuko wants it to keep running.
NAO: The scan is mine. Two years of a drone round the bronze model and every old print in the library. It's the only whole St Michael's there is.
- (decide)
+ [Why does Kagami want a church? #tone:optional]
    SEKI: Why does Kagami want a church?
    NAO: They collect what nobody else keeps. Streets, faces, memories. One day they'll sell it back to us as nostalgia.
    -> decide
+ [Keep it running. #tone:main]
    ~ set_flag("faithful_plan_keep")
    SEKI: Keep it running. I'll deal with the clerk.
    NAO: I'll cook you a permit that looks better than the real one. If Hideo squints at it, Setsuko has the envelope from the collection.
    NAO: He only takes paper after dark, at SAKE or in his doorway on Bramowa. In daylight he's honest.
    -> END
+ [Sell the scan to Kagami. #tone:main]
    ~ set_flag("faithful_sold")
    SEKI: Copy the scan for Kurosawa. Kagami pays, and Tessen gets a dead projector.
    NAO: Fine. It's your money. It was my church.
    Nao plugs a cable into her deck. The walls over the foundations flicker, thin out and go out one by one, the tower last. A transfer lights up on your screen.
    NAO: Done. Kagami has St Michael's now. Tell them the roof leaks.
    -> END
+ [Give the projector to Tessen. #tone:main]
    ~ set_flag("faithful_plan_hand")
    SEKI: Give me the projector. Tessen gets it whole, scan and all, and nobody gets in trouble.
    NAO: Nobody but the church.
    Nao unscrews the projector from its tripod. The church over you goes out at once, like a screen.
    NAO: Hideo takes things after dark, at SAKE or on Bramowa. Tell him it's heavier than it looks.
    -> END
+ [I need to think. #tone:leave]
    SEKI: I need to think.
    NAO: Think fast. Three nights, the order says.
    -> END

= waiting
{ has_flag("faithful_plan_hand"):
    NAO: You've got the projector. Hideo, after dark, SAKE or Bramowa. Don't drop it.
- else:
    NAO: The permit's on your phone. Hideo, after dark, SAKE or Bramowa. Or Setsuko's envelope, if he likes it the old way.
}
-> END

= kept
NAO: The permit holds. Tessen's system says the church is legal until 2080. I gave it a better bell tower while I was in there.
-> END

= after
{ has_flag("faithful_sold"):
    NAO: Kagami paid you. Good for you. I'm drawing a new scan from memory. It'll be worse.
- else:
    NAO: Tessen has the projector, I have a dead deck and a view of the Castle. Setsuko is gone, did you know? The neighbours say she went to her sister outside town.
}
-> END

// Hideo's part, from his talk (`m4-ulica.ink`): the order, the permit and the projector after dark (far from the fara and from Kurosawa on Zamkowa, so his coming is out of sight).
=== faithful_hideo ===
= warrant
{ not night_paper():
    HIDEO: Not in daylight. Orders like that I talk about after dark. SAKE, or my doorway on Bramowa.
    -> hideo.talk
}
~ set_flag("faithful_warrant")
SEKI: Tessen is switching off the hologram at the fara?
HIDEO: The fara. Yes. I carry the order in my bag like a stone. "Unlicensed projection of a historical object."
HIDEO: Three nights, then I switch it off, seal the projector and bring it to the office. I've never switched off a church before.
HIDEO: And a man from Kagami asks about it. Kurosawa. People like him don't ask, so I'm worried.
-> hideo.talk

= permit
{ not night_paper():
    HIDEO: Not here, not in daylight. Paper like that I take after dark. SAKE, or my doorway on Bramowa.
    -> hideo.talk
}
HIDEO: The permit for the fara. Right. Show me what you've got.
+ [Hand him Nao's forgery. #tone:hack]
    ~ set_flag("faithful_forged")
    ~ set_flag("faithful_kept")
    SEKI: Here. Renewed this morning, every stamp on it.
    HIDEO: It even has the hologram seal. The real ones don't, since the budget cuts. Fine, I'll log it. I've logged worse.
    -> hideo.talk
+ { has_flag("faithful_envelope") } [Give him the collection envelope. #tone:persuade]
    ~ set_flag("faithful_bribed")
    ~ set_flag("faithful_kept")
    SEKI: The faithful collected for the fee. Three hundred and twelve eddies. And a button.
    HIDEO: The fee is three hundred. Twelve for my trouble. Keep the button. I'll extend it myself, three years, signed.
    -> hideo.talk
+ [Not now. #tone:leave]
    SEKI: Not now.
    -> hideo.talk

= projector
{ not night_paper():
    HIDEO: In the street? With people watching? After dark, please. SAKE, or my doorway on Bramowa.
    -> hideo.talk
}
~ set_flag("faithful_surrendered")
~ set_flag("metro_pass")
SEKI: The fara's projector. Whole, scan and all.
HIDEO: You saved me a night with a screwdriver. The office thanks you, which means nothing.
HIDEO: But I can do one thing. A staff pass for the metro, unlimited. Tessen prints them for people who don't exist. Now you exist a little.
-> hideo.talk

// Kurosawa on Zamkowa below Brama Grodzka, from Hideo's order to the job's end.
=== faithful_kurosawa ===
{ has_flag("faithful_offer"):
    KUROSAWA: The offer stands. The child has the scan, and you have the child's trust. Do the arithmetic.
    -> END
}
-> faithful_kurosawa_pitch ->
-> END

// Kagami's offer, wherever Kurosawa stands (also in act II's passage and on the Castle's courtyard).
=== faithful_kurosawa_pitch ===
~ set_flag("faithful_offer")
KUROSAWA: Plac po Farze. The old woman and the child with the projector. Our archive has a gap where that church should be.
KUROSAWA: The scan in their projector is the only complete one. Kagami pays well for a copy, and the projector may go dark after. Tessen gets its order carried out. Everyone wins.
KUROSAWA: The child won't sell to me. She might sell through you.
->->

// One of the vigil at the foundations (the ending "kept").
=== faithful_vigil ===
{ game_hour >= 21 || game_hour < 3:
    WIERNY: Setsuko says the windows are where they always were. I never saw them, but I believe her.
- else:
    WIERNY: We rest by day. At night we keep the candles going, so the clerk can see it isn't empty.
}
-> END
