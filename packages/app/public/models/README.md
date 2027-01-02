# Obsada postaci (MVP)

Obsada z próbek VRoid Project (pobrane z OpenGameArt, „VRoid Studio CC0 models”). Licencja zapisana
w metadanych każdego pliku: VRoid Hub license v1 (użycie przez każdego, modyfikacja, redystrybucja
i użycie komercyjne dozwolone, bez wymogu atrybucji); `ganger.vrm` (Base_Male), `base-female.vrm`
(Base_Female) i `kurosawa.vrm` (HairSample_Male) mają w metadanych CC0.

| Plik | Źródło | Licencja | Rola |
|---|---|---|---|
| `seki.vrm` | generator postaci (`tools/blender/characters/seki`, ADR-0132 E8s) na ciele i szkielecie AvatarSample_D (千駄ヶ谷渋, `chars/seki/baza.vrm`); twarz, włosy, ubranie, wszczepy i tekstury własne; ciało pod ubraniem (E14a, gra go jeszcze nie rysuje) z siatek `base-female.vrm` (CC0) i stóp `mori.vrm` (AvatarSample_F, VRoid Hub 1.0: metadane `modification=allow`, `redistribution=allow`, `credit=unnecessary`, więc przeróbka i łączenie są dozwolone) | VRoid Hub 1.0 | Seki |
| `kaito.vrm` | Sakurada Fumiriya (桜田 史利矢) | VRoid Hub 1.0 | Kaito, fixer |
| `ganger.vrm` | Base_Male | CC0 | gangerzy Hebi |
| `civilian.vrm` | Sendagaya Shino (千駄ヶ谷篠) | VRoid Hub 1.0 | cywile |
| `mori.vrm` | AvatarSample_F (ヴィータ) | VRoid Hub 1.0 | Hana i inne |
| `ripperdoc.vrm` | generator postaci (`tools/blender`, ADR-0132) na szablonie Base_Male z [VRoid Studio CC0 models](https://opengameart.org/content/vroid-studio-cc0-models); głowa, ubrania i tekstura własne | CC0 (metadane VRM: `licenseName` CC0) | Doktor Mori; ten sam plik co `packages/engine/test/whole-figure.glb` |
| `base-female.vrm` | [Base_Female](https://opengameart.org/content/vroid-studio-cc0-models) (VRoidプロジェクト, `base_female.zip`, sha256 w `tools/assets/sources.json`) | CC0 (metadane VRM: `licenseName` CC0, `allowedUserName` Everyone, `commercialUssageName` Allow) | starsze kobiety: Ume, Kiku, Sachiko (ADR-0076, decyzja 7) |
| `kurosawa.vrm` | [HairSample_Male](https://opengameart.org/content/vroid-studio-cc0-models) (VRoidプロジェクト, `hairsample_male.zip`, sha256 w `tools/assets/sources.json`) | CC0 (metadane VRM: `licenseName` CC0, `allowedUserName` Everyone, `commercialUssageName` Allow) | Kurosawa (ADR-0076, decyzja 4) |

Zmiany względem oryginałów: tekstury zmniejszone do 1024 px, z morph targetów zostały tylko
mruganie i samogłoski (`blink`, `a`, `i`, `u`, `e`, `o`, same pozycje), pozostałe grupy blend shape
mają puste powiązania. Bez tego pliki ważą 14–21 MB. Polecenie:
`python3 tools/shrink_glb.py ORYGINAŁ.vrm models/x.vrm 1024 --keep-morphs=blink,a,i,u,e,o`.
`base-female.vrm`: 15,9 MB → 5,2 MB, bez COLOR_0 już w oryginale. `kurosawa.vrm`: 18,9 MB → 6,3 MB,
bez COLOR_0 już w oryginale.

`ktx2/`: te same pliki z teksturami bazowymi w KTX2 (UASTC) do ustawienia „Tekstury postaci: lżejsze” i `?tekstury=ktx2` (ADR-0076), na tej samej licencji co
oryginał. Po każdej zmianie `.vrm` trzeba powtórzyć `pnpm wypiek:ktx2`: `ktx2/raport.json` ma skrót pliku źródłowego,
a test `packages/app/test/ktx2-models.test.ts` porównuje go z plikiem.

Ta obsada zostaje w MVP gry (decyzja z 27.10.2026); własne postacie mogą ją zastąpić później. Wyłączenie: `?models=off`.
