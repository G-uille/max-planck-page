#!/usr/bin/env bash
# Activate the tested two-controller patch and the animated site's new entry point.
set -euo pipefail
r=$(cd "$(dirname "$0")" && pwd)
api=/var/www/arandupy-backend/max-planck-back/dist
site=/var/www/max-planck-page/dist
exec 9>/var/www/deploy-backups/.max-planck-release.lock
flock -n 9
cd "$r"
sha256sum -c payload.sha256 >/dev/null
echo "588a42f2724a9f91133c144aa9c98348bf4bd069bc876624b7eff4d0f968c846  $api/modules/courses/courses.service.js" | sha256sum -c -
echo "761a9ce7c3cde55f57758ea6c9f94c110b09d9fea7db65a5ae34666e13c59cb4  $api/modules/inscriptions/inscriptions.service.js" | sha256sum -c -
echo "701684198fe8375319bca3e8bf7fe9142c44739e130f6f9a874cf81469893cb8  $site/index.html" | sha256sum -c -
mkdir -p previous/back previous/page
cp -p "$site/index.html" previous/page/
services=(modules/courses/courses.service.js modules/inscriptions/inscriptions.service.js)
for file in "${services[@]}"; do
  node --check "back/$file"
  mkdir -p "previous/back/$(dirname "$file")"
  cp -p "$api/$file" "previous/back/$file"
done
publish() { install -m 644 "$1" "$2.mp-pending"; mv -f "$2.mp-pending" "$2"; }
rollback() {
  trap - ERR
  publish previous/page/index.html "$site/index.html"
  for file in "${services[@]}"; do publish "previous/back/$file" "$api/$file"; done
  pm2 restart arandupy-api >/dev/null
  echo "Restaurada la versión anterior" >&2
}
trap 'rollback; exit 1' ERR
for file in "${services[@]}"; do publish "back/$file" "$api/$file"; done
pm2 restart arandupy-api >/dev/null
ready=false
for n in {1..30}; do
  if [[ $(curl -s --max-time 3 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/course-purchases) == 401 ]]; then ready=true; break; fi
  sleep 1
done
test "$ready" = true
curl -fsS 'http://127.0.0.1:3000/public-courses?company=STACK_PARAGUAY' | node -e 'let s="";process.stdin.on("data",x=>s+=x).on("end",()=>{if(!Array.isArray(JSON.parse(s).courses))process.exit(1)})'
for file in page/assets/*; do publish "$file" "$site/assets/$(basename "$file")"; done
publish page/index.html "$site/index.html"
curl -fsS --resolve cursillomaxplanck.com:443:127.0.0.1 https://cursillomaxplanck.com/comprar/desarrollo-web | cmp - page/index.html
for file in page/assets/*; do
  curl -fsS --resolve cursillomaxplanck.com:443:127.0.0.1 "https://cursillomaxplanck.com/assets/$(basename "$file")" | cmp - "$file"
done
trap - ERR
echo "MP-DOS-OPCIONES-20261220 activa; respaldo $r/previous"
