#!/bin/bash
# cut.sh OUT.mp4 : joins frames and sound, with the picture letterboxed to 1920x1080
set -e;C=${TRAILER_CACHE:-$(dirname "$0")/../../build/trailer}
ffmpeg -y -v error -framerate 30 -i "$C/f/%05d.jpg" -i "$C/snd/mix.wav" -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,pad=1920:1080:0:132:black,format=yuv420p" \
 -c:v libx264 -preset ${PRESET:-slow} -crf ${CRF:-20} -maxrate 14M -bufsize 28M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -shortest "$1"
