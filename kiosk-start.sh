#!/bin/sh
# Start from the Raspberry Pi OS desktop (labwc) as the logged-in user.
set -eu
url=${1:?Bitte die vollstaendige Kiosk-URL angeben}
case "$url" in
  http://*/kiosk*|https://*/kiosk*) ;;
  *) echo "Kiosk-URL muss auf /kiosk verweisen" >&2; exit 2 ;;
esac
for cmd in chromium curl; do
  command -v "$cmd" >/dev/null || { echo "$cmd fehlt" >&2; exit 1; }
done
profile="${XDG_CONFIG_HOME:-$HOME/.config}/fasanerie-kiosk"
while :; do
  # The HTML route is static. This check does not query any transit feeds.
  until curl -fsS --max-time 10 -o /dev/null "$url"; do sleep 15; done
  chromium --user-data-dir="$profile" --kiosk --no-first-run \
    --noerrdialogs --disable-session-crashed-bubble "$url" || true
  sleep 10
done
