#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
site=/var/www/max-planck-page/dist
exec 9>/var/www/deploy-backups/.max-planck-release.lock
flock -n 9
sha256sum -c payload.sha256 >/dev/null
echo "7bee9ab4f55463a97e89146f6d39f9b450523df272deff9f5e788d952a2318e1  $site/index.html" | sha256sum -c -
mkdir -m 700 previous
cp -p "$site/index.html" previous/index.html
publish() { install -m 644 "$1" "$2.mp-pending"; mv -f "$2.mp-pending" "$2"; }
for file in page/assets/*; do publish "$file" "$site/assets/$(basename "$file")"; done
trap 'publish previous/index.html "$site/index.html"; exit 1' ERR
publish page/index.html "$site/index.html"
for route in / /checkout/desarrollo-web /comprar/desarrollo-web; do
  curl -fsS --max-time 15 --resolve cursillomaxplanck.com:443:127.0.0.1 "https://cursillomaxplanck.com$route" | cmp - page/index.html
done
for file in page/assets/*; do
  curl -fsS --max-time 15 --resolve cursillomaxplanck.com:443:127.0.0.1 "https://cursillomaxplanck.com/assets/$(basename "$file")" | cmp - "$file"
done
trap - ERR
echo "MP-CHECKOUT-UNIFICADO activa. Respaldo: $PWD/previous"
