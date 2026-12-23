# SCHTOFF CRM · Справочник продавца

Статический сайт-справочник по всему каталогу [schtoff.by](https://schtoff.by): 427 товаров, 12 категорий, бренды SCHTOFF, ELLECI, CATA, CIARKO, EDESA. Без бэкенда и базы данных — только HTML/CSS/JS.

## Что умеет

- **Обзор** — 12 категорий, ключевые цифры, быстрые переходы.
- **Как выбрать — для новичка** — простыми словами, что это за техника, что спросить у покупателя.
- **Сравнить 2 модели** — выберите категорию и две модели (например, две варочные поверхности или две микроволновки): таблица покажет параметры, подсветит отличия, объяснит разницу и покажет, что одинаково. Есть режим «только отличия».
- **Подбор по параметрам** — категория, бренд, бюджет, акции, поиск.
- **12 категорий** — карточки товаров с фото, характеристиками, пояснениями параметров, кнопками «Сравнить» и «Подробнее».
- **Словарь новичка** — 150+ терминов простыми словами + готовые фразы покупателю.
- **Вопросы и фразы** — частые вопросы и сценарии «если… — то…».
- **Все товары** — таблица с фильтрами, поиском и сортировкой.
- **Excel** — `site/Schtoff_catalog_tablica.xlsx` (все товары + лист на каждую категорию).

## Автообновление цен

Цены забираются из публичного WooCommerce Store API сайта schtoff.by скриптом `scripts/update-prices.mjs` (Node 18+, без зависимостей) и сохраняются в `site/data/prices.json`. Фронтенд при загрузке подтягивает свежий `prices.json`; если сайт открыт офлайн — использует цены из `site/data/catalog.js`.

Запуск вручную:

```bash
node scripts/update-prices.mjs
python -m pip install openpyxl && python scripts/build-xlsx.py   # опционально: пересобрать Excel
```

### Обновление цен на своём сервере (рекомендуется для schtoff.by)

GitHub Actions не может забирать цены с schtoff.by: сайт отдаёт `403 Forbidden` на запросы с IP-адресов GitHub (проверено — блокируются и API, и обычные страницы). Поэтому обновление запускается с обычного «домашнего» IP — на вашем сервере или Mac.

В репозитории:

- `server/update_prices.py` — обновление цен (Python 3.8+, только стандартная библиотека).
- `server/update_and_push.sh` — обновляет `site/data/prices.json`, при изменении коммитит и пушит в `main` → GitHub Pages пересобирает сайт.

На сервере (пример):

```bash
# 1. Один раз: доступ к репозиторию (deploy key с правом записи или PAT) и клонирование
git clone git@github.com:Vitali-lab/schtoff-crm.git ~/schtoff-crm
cd ~/schtoff-crm
python3 server/update_prices.py --site site   # проверка

# 2. Cron: каждый день в 07:00 по времени сервера
crontab -e
# 0 7 * * * /bin/sh $HOME/schtoff-crm/server/update_and_push.sh >> $HOME/schtoff-crm/price-update.log 2>&1
```

Если на сервере не настроен git-доступ для push — нужно добавить SSH deploy key с правом записи (Settings → Deploy keys → Add deploy key → Allow write access) либо использовать fine-grained PAT. Пароль от GitHub в скриптах не храним.

Альтернатива без git на сервере: запускать только `python3 server/update_prices.py --site /путь/к/сайту`, если сайт раздаётся с этого же сервера (nginx и т. п.), — тогда `prices.json` обновится локально без GitHub.

### GitHub Pages (деплой сайта)



В репозитории лежит workflow:

- `.github/workflows/pages.yml` — публикация папки `site` на GitHub Pages при каждом пуше в `main`.

После первого пуша включите Pages: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Сайт будет доступен по адресу `https://<username>.github.io/<repo>/`.

### Вариант без GitHub Actions

Если нужен только статический хостинг (Netlify / Vercel / любой), в `netlify.toml` уже прописано: `publish = "site"`, `command = "node scripts/update-prices.mjs"`. Для ежедневного обновления на Netlify можно вызывать Build hook по расписанию или просто запускать workflow выше — он обновляет `prices.json` в репозитории.

## Локальный просмотр

```bash
cd site
python3 -m http.server 8080
# открыть http://localhost:8080
```

Или просто открыть `site/index.html` двойным кликом — сайт работает офлайн (кроме подгрузки свежих цен).

## Структура

```
site/                     # готовый статический сайт (публикуется на Pages)
  index.html
  styles.css
  app.js
  data/catalog.js         # все 427 товаров + схемы категорий
  data/catalog.json       # то же в JSON (для скриптов)
  data/prices.json        # актуальные цены (обновляется скриптом)
  img/                    # фото товаров
  Schtoff_catalog_tablica.xlsx
scripts/
  update-prices.mjs       # обновление цен с schtoff.by
  build-xlsx.py           # сборка Excel из catalog.json + prices.json
.github/workflows/
  pages.yml
  update-prices.yml
```

## Источник данных

Каталог schtoff.by (WooCommerce Store API + карточки товаров). Характеристики и комплектация могут меняться — перед продажей сверяйте карточку товара, руководство и техлист.
