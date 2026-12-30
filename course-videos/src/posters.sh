#!/usr/bin/env bash
# Still pictures shown before a video starts, plus the welcome page picture
cd "$(dirname "$0")/../../public/course" || exit 1
f() { ffmpeg -v error -y -ss "$2" -i "$1.mp4" -frames:v 1 -vf scale=1280:-1 -q:v 3 "${3:-$1}.jpg"; }
f what-is-ann 32.2 home; f what-is-ann 40.5; f one-neuron 52.5; f the-network 52; f how-it-learns 53; f the-data 54.5
f the-buttons 38.5; f why-activation 25.5; f why-scaling 22.5; f overfitting 18.2; f batch-norm 11
f six-datasets 57; f scaling-methods 53.5; f encoding 29; f gradients 36; f activations 73; f hidden-layers 40; f starting-weights 59.8; f batch-or-layer 22.4
