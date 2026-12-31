import json
C="packages/engine/src/npr/toon-city.ts"; R="packages/engine/src/npr/toon-rooms.ts"; S="packages/engine/src/npr/shop-fronts.ts"
T=["packages/engine/test/facade-pane-cost.test.ts","packages/engine/test/shop-fronts.test.ts","packages/engine/test/clinic-portal-look.test.ts","packages/engine/test/model-street-windows.test.ts"]
K=T[:1]
m=[
("ściana: wyjście znika",C,"  if (rect < 0.5 && detail >= 1.0) return vec4(0.0);\n","",K),
("ściana: wyjście od połowy oddalenia",C,"detail >= 1.0) return","detail >= 0.5) return",K),
("ściana: wyjście nigdy",C,"detail >= 1.0) return","detail >= 3.0) return",K),
("ściana: wyjście także z okna",C,"if (rect < 0.5 &&","if (rect < 1.5 &&",K),
("ściana: próg szyby poniżej zera",C,"if (rect < 0.5 &&","if (rect < -0.5 &&",K),
("witryna: wyjście wokół szyby znika",C,"    if (vit < 0.5) return vec4(0.0);\n","",K),
("witryna: wyjście także z szyby",C,"if (vit < 0.5)","if (vit < 1.5)",T[:2]),
("daleko: średnia od połowy",C,"if (detail <= 0.0)","if (detail <= 0.5)",K),
("daleko: średnia nigdy",C,"if (detail <= 0.0)","if (detail <= -1.0)",K),
("daleko: blask bramy ×0,5",C,"glow = share * 0.3;","glow = share * 0.15;",K),
("daleko: blask ×3",C,"glow = share * 0.3;","glow = share * 0.9;",K),
("okno: światło nigdy",C,"if (lit > 0.0)","if (lit > 2.0)",T),
("okno: światło zawsze",C,"if (lit > 0.0)","if (lit > -1.0)",K),
("brama: pyta każde przęsło",C,"abs(c - 1.0) < 0.5) {","abs(c - 1.0) < 9.5) {",K),
("brama: nie pyta żadne",C,"abs(c - 1.0) < 0.5) {","abs(c - 1.0) < 0.0) {",K),
("pokój: szara szyba także za światłem",R,"if (!front && lit < 0.5)","if (!front && lit < 1.5)",K),
("pokój: szarej szyby nie ma",R,"if (!front && lit < 0.5)","if (!front && lit < 0.0)",T),
("pokój: zmrok pytany dla każdego okna",R,'shopDark("its", "night", "front")','shopDark("its", "night")',K),
("pokój: zmrok pytany drugi raz",R,'seed * 7.0))) * night > 0.5);", "night", "its")','seed * 7.0))) * night > 0.5);", "night")',K),
("witryna: zmrok pytany drugi raz",C,'seed * 7.0))) * night;", "night", "its")','seed * 7.0))) * night;", "night")',K),
("los: numer kliniki pominięty",S,"      by = ${one};\n","",T[2:3]),
("los: zmrok kliniki od własnego frontu",S,"dark(night, one)","dark(night)",T[2:3]),
("los: różowy od niższego progu",S,"roll > ${PINK} &&","roll > ${PINK} * 0.5 &&",T),
("los: różowy bez końca",S,"roll <= ${CLEAR} ?","roll <= ${CLEAR} * 3.0 ?",T),
("los: różowy tylko z przodu",S,"by < 3.5 ||","by < 1.5 ||",T),
("los: różowy w każdym miejscu ściany",S,"by < 3.5 ||","by < 10.5 ||",T),
("światła: róż neonów także bez neonów",S,"export const SHOP_LIGHT = `\n#ifdef NEON","export const SHOP_LIGHT = `\n#ifndef NOTHING",K),
("światła: szarość tylko z neonami",S,"#if defined(WORN) || defined(NEON)\n  ${over(WARMTH)}","#if defined(NEON)\n  ${over(WARMTH)}",K),
("światła: szarość także dziś",S,"#if defined(WORN) || defined(NEON)\n  ${over(WARMTH)}","#ifndef NOTHING\n  ${over(WARMTH)}",K),
("SIEĆ: szara bez domów",S,"if ((${greyHere}) &&","if (!(${greyHere}) &&",T),
("SIEĆ: szara także nocą",S,"&& !(${known ?? dark(night)})) h","&& (${known ?? dark(night)})) h",T),
("klinika bez neonów: własny los frontów",S,"#if defined(WORN) && !defined(NEON)","#if defined(WORN) && defined(NEON)",T),
]
import os
for n,f,a,b,t in m:
    s=open(f).read(); assert s.count(a)==1,(n,s.count(a))
json.dump({"opis":"Tańsze okna elewacji: wyjścia ściany spoza okna, los witryny raz na piksel, światła bez look; progi z obu stron i podłączenia","testy":T,"mutacje":[{"nazwa":n,"plik":f,"tekst":a,"zamiana":b,"oczekiwanie":"pada","testy":t} for n,f,a,b,t in m]},open("docs/mutacje/tansze-okna.json","w"),ensure_ascii=False,indent=1)
print(len(m))
