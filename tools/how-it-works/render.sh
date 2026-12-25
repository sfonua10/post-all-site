#!/bin/sh
# Draws the "How it works" video again and writes it to media/. Needs Node with Playwright, and ffmpeg.
# Run it after changing index.html here, or after changing the site's colours, typefaces or logos.
set -e
cd "$(dirname "$0")"
frames=$(mktemp -d)
out=../../media
mkdir -p "$out"
node render.js "$frames"
look="scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p"
tags="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
ffmpeg -y -loglevel error -framerate 30 -i "$frames/f%04d.png" -vf "$look" $tags -c:v libx264 -preset slow -crf 18 -profile:v high -level 4.0 -x264-params ref=4 -movflags +faststart -an "$out/how-it-works.mp4"
ffmpeg -y -loglevel error -framerate 30 -i "$frames/f%04d.png" -vf "$look" $tags -c:v libvpx-vp9 -crf 30 -b:v 0 -row-mt 1 -an "$out/how-it-works.webm"
# The poster is the first frame: the picture people see before they press play.
cp "$frames/f0000.png" "$out/how-it-works.png"
rm -r "$frames"
