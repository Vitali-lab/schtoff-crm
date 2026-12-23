#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SCHTOFF CRM · обновление цен с schtoff.by (Python 3.8+, только стандартная библиотека).
Запуск:  python3 server/update_prices.py --site site
Пишет:   site/data/prices.json
"""
import argparse, json, os, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta

API = 'https://schtoff.by/wp-json/wc/store/v1/products'
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120 Safari/537.36')

def fetch_json(url, tries=3, timeout=30):
    last = None
    for attempt in range(1, tries + 1):
        try:
            req = urllib.request.Request(url, headers={
                'User-Agent': UA,
                'Accept': 'application/json',
                'Accept-Language': 'ru-RU,ru;q=0.9',
                'Referer': 'https://schtoff.by/',
            })
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            last = e
            if attempt < tries:
                time.sleep(2 * attempt)
    raise RuntimeError(f'Не удалось получить {url}: {last}')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--site', default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'site'),
                    help='папка сайта (в ней data/prices.json)')
    args = ap.parse_args()
    all_products = []
    for page in range(1, 11):
        url = f'{API}?per_page=100&page={page}&orderby=id&order=asc'
        data = fetch_json(url)
        if not isinstance(data, list) or not data:
            break
        all_products.extend(data)
        if len(data) < 100:
            break
    if not all_products:
        raise SystemExit('API вернул пустой список — цены не обновлены')
    prices = {}
    for p in all_products:
        pr = p.get('prices') or {}
        try:
            price_minor = int(pr.get('price')) if pr.get('price') is not None else 0
        except Exception:
            price_minor = 0
        try:
            regular_minor = int(pr.get('regular_price')) if pr.get('regular_price') is not None else 0
        except Exception:
            regular_minor = 0
        price = round(price_minor / 100) if price_minor > 0 else None
        regular = round(regular_minor / 100) if regular_minor > 0 else None
        prices[str(p.get('id'))] = {
            'price': price,
            'old_price': regular if (regular is not None and price is not None and regular > price) else None,
            'sku': p.get('sku') or '',
        }
    now = datetime.now(timezone.utc)
    minsk = now.astimezone(timezone(timedelta(hours=3)))
    payload = {
        'updated_at': now.strftime('%Y-%m-%dT%H:%M:%S.') + f'{now.microsecond // 1000:03d}Z',
        'updated_label': minsk.strftime('%d.%m.%Y'),
        'source': API,
        'count': len(prices),
        'prices': prices,
    }
    out = os.path.join(args.site, 'data', 'prices.json')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = out + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, out)
    print(f"[prices] {len(prices)} товаров обновлено → {out} ({payload['updated_label']})")

if __name__ == '__main__':
    main()
