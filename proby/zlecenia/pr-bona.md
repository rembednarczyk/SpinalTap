Bramka czasu testów na #1233 oznaczyła test „builds the Bona pavilion…” (16,1 s, 81% limitu 20 s na wolnym runnerze). Test generował od nowa kawałek mapy z pawilonem, a całe miasto jest już w pamięci (`city.ts`, budowane raz przed testami). Sonda porównała pawilon w całym mieście i w samym kawałku: identyczny. Lokalnie 0,07 s, 13/13 testów pliku, typecheck i lint OK.

Zmiana tylko w teście, niskie ryzyko.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
