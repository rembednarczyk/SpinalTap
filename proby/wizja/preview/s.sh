#!/bin/bash
cd "$(dirname "$0")/.." && node preview/build.mjs && timeout 280 nice -n 10 node preview/shot.mjs "$@"
