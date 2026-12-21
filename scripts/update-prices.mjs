#!/usr/bin/env node
/**
 * SCHTOFF CRM · ежедневное обновление цен с schtoff.by
 * Использование: node scripts/update-prices.mjs
 * Никаких зависимостей: Node 18+ (встроенный fetch).
 * Читает публичный WooCommerce Store API и пишет site/data/prices.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'site', 'data', 'prices.json');
const API = 'https://schtoff.by/wp-json/wc/store/v1/products';

async function fetchPage(page) {
  const url = `${API}?per_page=100&page=${page}&orderby=id&order=asc`;
  const res = await fetch(url, { headers: { 'User-Agent': 'SchtoffCRM-price-updater/1.0', 'Accept': 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function main() {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const data = await fetchPage(page);
    if (!Array.isArray(data) || data.length === 0) break;
    all.push(...data);
    if (data.length < 100) break;
  }
  const prices = {};
  for (const p of all) {
    const priceMinor = Number(p?.prices?.price);
    const regularMinor = Number(p?.prices?.regular_price);
    const price = (!Number.isFinite(priceMinor) || priceMinor <= 0) ? null : Math.round(priceMinor / 100);
    const regular = (!Number.isFinite(regularMinor) || regularMinor <= 0) ? null : Math.round(regularMinor / 100);
    prices[String(p.id)] = {
      price,
      old_price: (regular != null && price != null && regular > price) ? regular : null,
      sku: p.sku || ''
    };
  }
  const now = new Date();
  const minsk = new Date(now.getTime() + 3 * 3600 * 1000); // UTC+3
  const label = `${String(minsk.getUTCDate()).padStart(2, '0')}.${String(minsk.getUTCMonth() + 1).padStart(2, '0')}.${minsk.getUTCFullYear()}`;
  const payload = {
    updated_at: now.toISOString(),
    updated_label: label,
    source: API,
    count: Object.keys(prices).length,
    prices
  };
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload), 'utf8');
  console.log(`[prices] ${payload.count} products updated → ${path.relative(ROOT, OUT)} (${label})`);
}
main().catch(err => { console.error('[prices] update failed:', err.message); process.exit(1); });
