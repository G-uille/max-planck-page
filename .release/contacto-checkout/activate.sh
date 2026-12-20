#!/usr/bin/env bash
# Run inside the verified MP-CONTACTO-CHECKOUT delivery on the Max Planck droplet.
set -Eeuo pipefail
release=$(cd "$(dirname "$0")" && pwd)
backend=/var/www/arandupy-backend/max-planck-back
api=$backend/dist
admin=/var/www/admin
page=/var/www/max-planck-page/dist
cd "$release"
exec 9>/var/www/deploy-backups/.max-planck-release.lock
flock -n 9
sha256sum -c payload.sha256 >/dev/null
sha256sum -c baseline.sha256 >/dev/null
mkdir -m 700 previous
for component in page back; do
  case "$component" in admin) target=$admin;; page) target=$page;; back) target=$api;; esac
  while read -r file; do
    if [[ -f "$target/$file" ]]; then
      mkdir -p "previous/$component/$(dirname "$file")"
      cp -p "$target/$file" "previous/$component/$file"
    fi
  done < <(cd "$component" && find . -type f)
done
install_file() {
  local src=$1 dest=$2
  mkdir -p "$(dirname "$dest")"
  install -m 644 "$src" "$dest.mp-pending"
  mv -f "$dest.mp-pending" "$dest"
}
restore() {
  trap - ERR
  for component in back page; do
    case "$component" in back) target=$api;; admin) target=$admin;; page) target=$page;; esac
    while read -r file; do install_file "$release/previous/$component/$file" "$target/$file"; done < <(cd "$release/previous/$component" && find . -type f)
  done
  pm2 restart arandupy-api >/dev/null
  echo 'Restaurados los archivos anteriores. Se conservan los datos de compras.' >&2
}
trap 'restore; exit 1' ERR
# Only the purchase migration is eligible to run.
cd "$backend"
node - "$release" <<'NODE'
const {DataSource}=require('typeorm');
const {options}=require('./dist/database/data-source.js').default;
const {PurchaseContact1797800000000}=require(process.argv[2]+'/back/database/migrations/1797800000000-PurchaseContact.js');
const db=new DataSource({...options,logging:false,synchronize:false,migrationsRun:false,entities:[],migrations:[PurchaseContact1797800000000]});
(async()=>{await db.initialize();try {
 await db.runMigrations({transaction:'none'});
 await db.query('SELECT phone,whatsapp_opt_in,sms_opt_in,notification_opt_in_at FROM course_purchases LIMIT 0');
}finally{await db.destroy();}})().catch(e=>{console.error('Fallo de migración:',e.code || e.name);process.exitCode=1;});
NODE
cd "$release"
while read -r file; do install_file "back/$file" "$api/$file"; done < <(cd back && find . -type f)
pm2 restart arandupy-api >/dev/null
ready=false
for attempt in {1..30}; do
  if [[ $(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://127.0.0.1:3000/course-purchases) == 401 ]]; then ready=true; break; fi
  sleep 1
done
test "$ready" = true
# A guarded resource and a public lookup exercise both new controllers.
test "$(curl -s -o /dev/null -w '%{http_code}' 'http://127.0.0.1:3000/public-purchases/0/quote?count=1')" = 404
curl -fsS 'http://127.0.0.1:3000/public-courses?company=MAX_PLANCK' | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(!Array.isArray(JSON.parse(s).courses))process.exit(1)})'
for component in page; do
  if [[ $component == admin ]]; then target=$admin; host=admin.cursillomaxplanck.com; else target=$page; host=cursillomaxplanck.com; fi
  while read -r file; do install_file "$component/$file" "$target/$file"; done < <(cd "$component" && find . -type f ! -name index.html)
  install_file "$component/index.html" "$target/index.html"
  curl -fsS --max-time 15 --resolve "$host:443:127.0.0.1" "https://$host/" | cmp - "$component/index.html"
  while read -r file; do
    curl -fsS --max-time 20 --resolve "$host:443:127.0.0.1" "https://$host/$file" | cmp - "$target/$file"
  done < <(grep -oE 'assets/[A-Za-z0-9_-]+\.(js|css)' "$component/index.html")
done
trap - ERR
echo "MP-CONTACTO-CHECKOUT activa. Respaldo: $release/previous"
