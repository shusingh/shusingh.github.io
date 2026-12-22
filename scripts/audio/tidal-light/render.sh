#!/bin/sh
# Run from any directory. The files are written beside this script.
set -eu
cd "$(dirname "$0")"
node score.cjs
ffmpeg -loglevel error -y -f f32le -ar 44100 -ac 2 -i music.raw -codec:a libmp3lame -b:a 160k -metadata title="Tidal Light" -metadata album="Homepage studies" music.mp3
rm -f music.raw
