# Próba tłumu (T0)

`crowd-trial.bin` to osoby zastępcze próby wykonalności tłumu (`?tlum=`), wczytywane tylko z tym parametrem. Nie są to mieszkańcy z generatora (ADR-0132), tylko ciała o jego budżetach: 10, 4, 1,2 i 0,4 tys. trójkątów, 48 B na wierzchołek.

| Źródło | Autor | Licencja | Zmiany |
|---|---|---|---|
| `models/base-female.vrm` ([Base_Female](https://opengameart.org/content/vroid-studio-cc0-models)) | VRoidプロジェクト | CC0 (metadane VRM: `licenseName` CC0) | cztery wersje odległości, 24 i 60 kości, tekstury w jednym atlasie, ubrania i włosy w szarości |
| `models/ganger.vrm` ([Base_Male](https://opengameart.org/content/vroid-studio-cc0-models)) | VRoidプロジェクト | CC0 (metadane VRM: `licenseName` CC0) | jak wyżej |

Punkty osób na Rynku: `tools/crowd_trial_places.json`. Odtworzenie pliku: `python3 tools/crowd_trial.py` (wymaga `numpy`, `scipy`, `Pillow` i `node`).

Po zakończeniu próby katalog, `tools/crowd_trial*`, `packages/engine/src/renderer/trial` i `packages/app/src/crowd-trial*.ts` można usunąć razem z parametrem.
