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

### GitHub Pages + ежедневное расписание (рекомендуется)

В репозитории уже лежат workflows:

- `.github/workflows/pages.yml` — публикация папки `site` на GitHub Pages при каждом пуше в `main`.
- `.github/workflows/update-prices.yml` — запускается по расписанию **каждый час с 04:00 до 08:00 UTC (07:00–11:00 Минск)**: `update-prices.mjs` забирает цены, пересобирает Excel, коммитит изменения и публикует сайт. Если цены не изменились — коммит и деплой пропускаются. Несколько запусков подряд страхуют от задержек или пропусков cron на стороне GitHub (scheduled workflows у GitHub — best-effort). Можно запустить вручную: Actions → «Update prices daily and deploy» → Run workflow.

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
