# ADR-0013: Scena audio: muzyka warstwowa, ambient pozycyjny, miks

## Kontekst
ADR-0009 dał jednorazowe cue i zapętlony szum deszczu. Do „wysycenia” dźwięku potrzebny jest stan ciągły: nastrój muzyki (eksploracja, walka, overdrive, dialog), pozycja słuchacza (buczenie neonów, para z włazów, kroki zależne od prędkości) i głośności szyn do ustawień. Nadal bez plików audio.

## Decyzja
- `core` dostaje drugi port, `AudioScenePort` (`setMood`, `setListener`, `setVolume`, `getVolume`), oraz typy `MusicMood`, `AudioBus`, `AudioListenerPose`. `AudioPort` zostaje bez zmian, więc istniejące fake'i i `sim` nie zmieniają się (złoty hash bez zmian).
- `SynthAudio` implementuje oba porty. Logika jest czysta i testowana bez WebAudio: `MusicDirector` (nastrój i miks warstw), `MusicSequencer` (proceduralna pętla w a-moll, i–VI–III–VII, 4 takty, 92 BPM), `VoicePool` (limit głosów z priorytetem i kradzieżą najstarszego), `MixState` (głośności i ducking), `emitterMix` (spadek z odległością i panorama względem słuchacza).
- Walka i overdrive są też wykrywane z samych cue (`shot`, `hurt`, `overdrive` …), więc muzyka reaguje, zanim aplikacja zacznie wołać `setMood`. Dialog ustawia aplikacja (`setMood("dialog")`), co ścisza muzykę (ducking).
- Graf: szyny `music`, `sfx`, `ambience` → `master` → kompresor → wyjście. Ogon pogłosu zaułka to splot z generowanej odpowiedzi impulsowej; memory-glitch idzie przez bitcrusher (WaveShaper ze schodkową krzywą) z modulacją wysokości. Węzły stałe (szyny, pogłos, crusher, pętle ambientu) powstają raz przy `unlock()`; w klatce tylko zmiany parametrów. Pozycja jest liczona ręcznie (spadek odwrotny do odległości + `StereoPanner`), bez `PannerNode` na każde źródło.
- Kontekst powstaje dopiero w `unlock()` (pierwszy gest). Brak `AudioContext` lub błąd konstrukcji wyłącza dźwięk bez wyjątku.

## Konsekwencje
Aplikacja (Infra) podpina później: `setListener` w każdej klatce renderu, `setMood("dialog"/"explore")` przy otwieraniu i zamykaniu dialogu, `setVolume` w ustawieniach. Do tego czasu działa ambient, muzyka z wykrywaniem walki i nowe SFX.

## Dopisek: nagrania CC0 obok syntezy
- `SynthAudio` przyjmuje opcjonalny `AudioSampleManifest` (cue → zestaw wariantów, kroki, pętla deszczu). Manifest z URL-ami buduje aplikacja (`packages/app/src/audio-manifest.ts`, pliki w `packages/app/public/audio` z README licencji); engine nie zna ścieżek. `?audio=off` zostawia samą syntezę.
- `SampleBank` pobiera i dekoduje (`fetch` + `decodeAudioData`) każdy URL raz, leniwie po `unlock()`, z cache. Nagranie gra przez tę samą pulę głosów, szynę, panoramę i wysyłkę pogłosu co synteza; wariant losowany bez powtórzenia poprzedniego, wysokość 1 ± `pitch`. Zestaw może mieć `layerSynth`, wtedy synteza gra pod nagraniem.
- Dopóki nagranie się nie zdekoduje, albo gdy plik jest niedostępny lub nie do zdekodowania (np. Vorbis w starym Safari), cue i kroki są syntezowane. Zapętlone nagranie deszczu wchodzi na szynę `ambience` z narastaniem, a syntetyczny szum deszczu zostaje pod nim ciszej (`synthLevel`).
- Typ `AudioCue` bez zmian, więc `sim` i złoty hash nie są dotknięte.

## Dopisek 13.12: krok z parametrów postaci
Prośba użytkownika 13.12: „Dźwięk kroków ma być dopasowany do bazowych parametrów postaci”.
- Kontrakt: `AudioListenerPose` dostaje opcjonalne pole `step: FootstepProfile` (`gait` skradanie, chód albo sprint; `speed` prędkość trybu; `stride` długość kroku; `mass` masa względem postaci bez pancerza; `pace` prędkość trybu względem bazowego sprintu). Brak pola (brak postaci) zostawia kroki zależne od samej prędkości, więc fake'i i inne adaptery się nie zmieniają.
- Profil liczy czysta funkcja `footstepProfile(stats, worn, gait)` w `sim/src/presentation` (symulacja jej nie czyta, złoty hash bez zmian): prędkość trybu to `moveSpeed` postaci razy mnożnik trybu (skradanie z perkiem Prowler, sprint `SPRINT_MULTIPLIER`); kadencja bazowego chodu to 171 kroków na minutę klipu biegu, a krok rośnie jak prędkość^0,6 (Alexander 1976); masa to 1 plus średni pancerz noszonych ubrań na strefach jako część `ZONE_ARMOR_CAP` (implanty i premia Tech nie ważą). Tryb z postawy encji (`crouched`, `sprinting`), nie z prędkości. Aplikacja podaje `playerFootstep(domain, player)` w `setListener`.
- Audio (`engine/src/audio/footstep-voice.ts`) mapuje profil bez własnych nastaw: głośność to pęd kroku (masa × tempo), ściszany do połowy przy niepełnej prędkości trybu; wysokość 1/√masa; dolnoprzepustowy 20 kHz × tempo² (energia uderzenia: skradanie ok. 1,7 kHz, chód 6,9 kHz, sprint otwarty); odstęp na własnym zegarze to długość kroku przez prędkość. Te same wartości dostaje nagranie (tempo odtwarzania i filtr) i synteza.
- Poza zakresem: kroki NPC (dziś ich nie ma, punkt w backlogu) i nowe nagrania (podmiana klipów po odsłuchu użytkownika).
