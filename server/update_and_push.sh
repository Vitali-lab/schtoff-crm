#!/bin/sh
# Ежедневное обновление цен на сервере + публикация на GitHub Pages.
# Путь к репозиторию можно задать переменной REPO_DIR или поправить ниже.
set -e
REPO_DIR="${REPO_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "$REPO_DIR"
echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] start price update in $REPO_DIR"
git pull --rebase --quiet origin main || true
python3 server/update_prices.py --site site
if git diff --quiet -- site/data/prices.json; then
  echo "prices.json не изменился — коммит не нужен"
  exit 0
fi
git add site/data/prices.json
# Excel пересобираем, только если на сервере установлен openpyxl
if python3 -c "import openpyxl" >/dev/null 2>&1; then
  python3 scripts/build-xlsx.py || echo "WARN: не удалось пересобрать Excel"
  git add site/Schtoff_catalog_tablica.xlsx || true
fi
git -c user.name="schtoff-server" -c user.email="server@schtoff.local" commit -q -m "chore: update prices $(date -u +%Y-%m-%d)"
git push --quiet origin main
echo "[$(date '+%Y-%m-%d %H:%M:%S %Z')] prices updated and pushed"
