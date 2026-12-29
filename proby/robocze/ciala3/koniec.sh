#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/ciala3
until [ -f lancuch.log ]; do sleep 2; done
export C3_FPS=60 C3_MO=24 C3_V=0,1.4,4; ./run.sh $S/v-ciala3-war $S/ciala3/final60.jsonl
