#!/usr/bin/env bash
# Transcode raw .mov demo videos to web-optimized web formats.
#
# Input:  public/vids/*.mov (full-resolution QuickTime captures)
# Output: public/vids/*.webm (VP9, served to Chromium + Firefox)
#         public/vids/*.mp4  (H.264 baseline, served to Safari / iOS)
#
# Strategy:
#   - Max 1280px wide (scaling preserves aspect ratio). 1910px demos are
#     pointless bandwidth for a marketing page; users see a thumbnail.
#   - CRF 30 is visually transparent for screencast content with flat
#     backgrounds. Bitrate drops 70-80% from the source.
#   - Strip audio. These are silent screen recordings.
#   - H.264 "baseline" profile is the widest-compatible (iOS Safari,
#     ancient Android, whatever). Slightly larger than "main" but we're
#     already tiny after CRF 30.
#
# Run from the marketing directory:
#   ./scripts/transcode-vids.sh
#
# Requires ffmpeg. Install via: brew install ffmpeg

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RESET='\033[0m'

err()  { printf "${RED}error:${RESET} %s\n" "$1" >&2; }
ok()   { printf "${GREEN}ok:${RESET} %s\n" "$1"; }
info() { printf "${YELLOW}..${RESET} %s\n" "$1"; }

if ! command -v ffmpeg >/dev/null 2>&1; then
  err "ffmpeg not installed. Run: brew install ffmpeg"
  exit 1
fi

VIDS_DIR="$(dirname "$0")/../public/vids"
if [ ! -d "$VIDS_DIR" ]; then
  err "vids directory not found: $VIDS_DIR"
  exit 1
fi

cd "$VIDS_DIR"

shopt -s nullglob
sources=(*.mov)
if [ ${#sources[@]} -eq 0 ]; then
  err "no .mov files found in $VIDS_DIR"
  exit 1
fi

for src in "${sources[@]}"; do
  base="${src%.mov}"
  webm="${base}.webm"
  mp4="${base}.mp4"

  info "transcoding: $src"

  # WebM (VP9). -b:v 0 with -crf uses constant-quality mode. -row-mt 1
  # enables row-based multithreading (faster encode on multi-core boxes).
  if [ -f "$webm" ]; then
    info "  $webm exists, skipping"
  else
    ffmpeg -hide_banner -loglevel warning -i "$src" \
      -vf "scale='min(1280,iw)':'-2'" \
      -c:v libvpx-vp9 -crf 30 -b:v 0 \
      -row-mt 1 \
      -an \
      -deadline good -cpu-used 2 \
      "$webm"
    ok "  -> $webm"
  fi

  # MP4 (H.264 baseline). -movflags +faststart moves the moov atom to
  # the front so the browser can start rendering before the full file
  # downloads.
  if [ -f "$mp4" ]; then
    info "  $mp4 exists, skipping"
  else
    ffmpeg -hide_banner -loglevel warning -i "$src" \
      -vf "scale='min(1280,iw)':'-2'" \
      -c:v libx264 -profile:v baseline -level 3.1 -preset slow -crf 30 \
      -pix_fmt yuv420p \
      -movflags +faststart \
      -an \
      "$mp4"
    ok "  -> $mp4"
  fi
done

echo
ok "done. Sizes:"
du -h *.webm *.mp4 2>/dev/null | sort -h
echo
info "Remove the original .mov files once the web versions look correct:"
echo "  rm public/vids/*.mov"
