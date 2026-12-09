#!/bin/sh
# Download the original photos used on the homepage into <output-dir>.
# Licences and credits are listed in src/data/credits.ts.
# Usage: sh tools/fetch-photos.sh <output-dir>
set -eu
OUT="${1:?output dir required}"
mkdir -p "$OUT"
UA="cs-septic-homepage-build/1.0"

get() { curl -sSL -A "$UA" -o "$OUT/$1" "$2"; echo "fetched $1"; }

# Pexels (Pexels licence, no attribution required)
for id in 7601179 37627673 31096876 8109514 12164798; do
  get "pexels-$id.jpg" "https://images.pexels.com/photos/$id/pexels-photo-$id.jpeg?auto=compress&cs=tinysrgb&w=2400"
done

# Wikimedia Commons
C=https://upload.wikimedia.org/wikipedia/commons
get commons-install-clay.jpg "$C/1/1f/Septic_tank_installation_-_geograph.org.uk_-_7914060.jpg"
get commons-risers.jpg "$C/a/a9/Septic_Tank_%283190648345%29.jpg"
get commons-pump-riser.jpg "$C/9/99/Greywater_septic_tank_outlet_%283255728552%29.jpg"
get commons-lids.jpg "$C/8/80/Septic_tank_image_01.jpg"

# Flickr, GlissMedia "Septic System Install" series (CC BY-SA 2.0)
get flickr-install-07.jpg "https://live.staticflickr.com/6179/6173309085_a854fdb0c4_b.jpg"
