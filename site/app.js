/* SCHTOFF CRM · Справочник продавца — вся техника schtoff.by */
(function () {
  'use strict';

  const RAW = window.CATALOG || { records: [], cats: {} };
  const CATS = RAW.cats || {};
  const CAT_KEYS = Object.keys(CATS);
  const RECORDS = (RAW.records || []).map(r => Object.assign({}, r));

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmt(n) { return Number(n).toLocaleString('ru-RU'); }
  function plural(n, f) {
    const n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return f[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return f[1];
    return f[2];
  }
  function brandLabel(b) { return b === 'Schtoff' ? 'SCHTOFF' : (b || 'Без бренда'); }
  function catOf(rec) { return CATS[rec.category] || { name: rec.category_name || '', plural: rec.category_name || '', fields: [] }; }
  function bySlug(slug) { return RECORDS.find(r => r.slug === slug); }
  function byCat(cat) { return RECORDS.filter(r => r.category === cat); }
  function sortPrice(a, b) {
    const pa = a.price == null ? Infinity : a.price, pb = b.price == null ? Infinity : b.price;
    return pa - pb || String(a.model).localeCompare(String(b.model), 'ru');
  }
  function priceStr(rec, withOld) {
    if (rec.price == null) return 'Цена по запросу';
    let s = fmt(rec.price) + ' BYN';
    if (withOld && rec.old_price && rec.old_price > rec.price) s += ` · было ${fmt(rec.old_price)}`;
    return s;
  }
  function isSale(rec) { return rec.sale || (rec.old_price && rec.price && rec.old_price > rec.price); }
  function specVal(rec, key) {
    if (key === 'price') return rec.price == null ? '' : fmt(rec.price) + ' BYN';
    const v = rec.specs && rec.specs[key];
    return v == null ? '' : String(v).trim();
  }
  function fieldValue(rec, key) {
    if (key === 'price') return rec.price == null ? 'Цена по запросу' : fmt(rec.price) + ' BYN';
    return specVal(rec, key);
  }
  const CAT_SYN = {
    hobs: 'плита варочная панель поверхность конфорка',
    hoods: 'вытяжка вытяжной зонт',
    ovens: 'духовка духовой шкаф',
    microwaves: 'микроволновка свч микроволновая печь',
    dishwashers: 'посудомойка посудомоечная машина',
    sinks: 'мойка раковина',
    mixers: 'смеситель кран',
    fans: 'вентилятор вытяжной',
    warming: 'шкаф подогрева посуды',
    filters: 'фильтр',
    sink_accessories: 'аксессуар',
    grills: 'гриль мангал барбекю противень'
  };
  function hay(rec) {
    const s = rec.specs || {};
    return [rec.model, rec.name, rec.brand, brandLabel(rec.brand), rec.category_name, rec.highlight, rec.excerpt, CAT_SYN[rec.category] || '', rec.category,
      Object.values(s).filter(v => typeof v === 'string').join(' '), (rec.chips || []).join(' ')].join(' ').toLowerCase();
  }
  function matchesHay(rec, q) {
    const h = hay(rec);
    return String(q || '').toLowerCase().trim().split(/\s+/).every(t => !t || h.includes(t));
  }
  function hayNorm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
  function normCmp(s) {
    let v = hayNorm(s).replace(/(\d)\s+(\d{3})(?!\d)/g, '$1$2');
    if (/^[аa]\+/.test(v)) v = v.replace(/^а/, 'a');
    return v;
  }
  function svg(name, cls) {
    const icons = {
      chev: '<svg class="' + (cls || 'chev') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>',
      file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
      warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 19h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>'
    };
    return icons[name] || '';
  }
  const CAT_ICONS = {
    hobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="2.2"/><circle cx="16" cy="10" r="2.2"/><circle cx="8" cy="16" r="1.4"/><circle cx="16" cy="16" r="1.4"/></svg>',
    hoods: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-2 8H6L4 5Z"/><path d="M7 13v3M12 13v4M17 13v3"/><path d="M4 21h16"/></svg>',
    ovens: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16"/><circle cx="8" cy="6" r=".8"/><circle cx="12" cy="6" r=".8"/><rect x="7" y="12" width="10" height="6" rx="1"/></svg>',
    microwaves: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="6" y="8" width="9" height="8" rx="1"/><path d="M18 8v.01M18 11v.01M18 14v.01"/></svg>',
    dishwashers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><circle cx="8" cy="6" r=".7"/><circle cx="12" cy="6" r=".7"/><path d="M8 12h8M8 15h8"/></svg>',
    sinks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18v3a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-3Z"/><path d="M12 10V6a2 2 0 0 1 4 0"/><path d="M16 6h3"/></svg>',
    mixers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9"/><path d="M12 9H7a4 4 0 0 0 0 8h1"/><path d="M12 9h2a3 3 0 0 0 3-3V3"/><circle cx="12" cy="20" r="1"/></svg>',
    fans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 3-7s2 4-1 6M14 12c4 0 7 1 7 3s-4 2-6-1M12 14c0 4-1 7-3 7s-2-4 1-6M10 12c-4 0-7-1-7-3s4-2 6 1"/></svg>',
    warming: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 11h10M7 14h6"/><path d="M8 4c0 1 1 1 1 2M12 3c0 1 1 1 1 2M16 4c0 1 1 1 1 2"/></svg>',
    filters: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v4l-5 6v6l-6-2v-4L4 8V4Z"/></svg>',
    sink_accessories: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14v13H5z"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/><path d="M9 12h6"/></svg>',
    grills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16l-2 10H6L4 9Z"/><path d="M8 4v3M12 3v4M16 4v3"/><path d="M7 19l-2 2M17 19l2 2"/></svg>'
  };
  const BRAND_DOT = { Schtoff: '#e1251b', ELLECI: '#175cd3', CATA: '#b54708', Ciarko: '#067647', EDESA: '#7a2e0e' };
  const NAV_NAMES = { hobs: 'Варочные поверхности', hoods: 'Вытяжки', ovens: 'Духовые шкафы', microwaves: 'Микроволновки', dishwashers: 'Посудомойки', sinks: 'Мойки', mixers: 'Смесители', fans: 'Вентиляторы', warming: 'Подогрев посуды', filters: 'Фильтры для вытяжек', sink_accessories: 'Аксессуары для моек', grills: 'Мангалы и грили' };

  // ---------------- Price loading ----------------
  function applyPrices(data) {
    if (!data || !data.prices) return;
    RECORDS.forEach(r => {
      const p = data.prices[String(r.id)] || data.prices[r.id];
      if (!p) return;
      r.price = (p.price == null ? null : Number(p.price));
      r.old_price = (p.old_price != null && r.price != null && Number(p.old_price) > r.price) ? Number(p.old_price) : null;
    });
    const el = $('#lastUpdated');
    if (el && data.updated_label) {
      el.textContent = 'цены на ' + data.updated_label;
      if (data.updated_at) {
        const ageH = (Date.now() - new Date(data.updated_at).getTime()) / 3600000;
        if (ageH > 36) { el.textContent = '⚠ цены от ' + data.updated_label + ' — обновление задерживается'; el.style.color = '#b54708'; }
      }
    }
  }
  async function loadPrices() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      const res = await fetch('data/prices.json?ts=' + Date.now(), { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return;
      applyPrices(await res.json());
    } catch (e) { /* офлайн или file:// — используем цены из catalog.js */ }
  }

  // ---------------- Modal ----------------
  function openModel(slug) {
    const rec = bySlug(slug);
    if (!rec) return;
    const cat = catOf(rec);
    const specs = cat.fields.map(f => {
      if (f.key === 'features') return '';
      const v = fieldValue(rec, f.key);
      if (!v) return '';
      return `<div class="mp-spec"><dt>${esc(f.label)}</dt><dd>${esc(v)}</dd><div class="mp-hint">${esc(f.hint)}</div></div>`;
    }).join('');
    const feats = (rec.chips && rec.chips.length) ? `<div class="mp-section"><h4>Функции и особенности</h4><div class="rec-chips">${rec.chips.map(c => `<span>${esc(c)}</span>`).join('')}</div></div>` : '';
    const desc = rec.excerpt ? `<div class="mp-section"><h4>Описание</h4><p class="mp-desc">${esc(rec.excerpt)}</p></div>` : '';
    const docs = [];
    if (rec.manual_url) docs.push(`<a href="${esc(rec.manual_url)}" target="_blank" rel="noopener">Руководство PDF ↗</a>`);
    if (rec.tech_url) docs.push(`<a href="${esc(rec.tech_url)}" target="_blank" rel="noopener">Техлист PDF ↗</a>`);
    if (!docs.length && rec.docs) {
      rec.docs.slice(0, 3).forEach(d => { if (d.href) docs.push(`<a href="${esc(d.href)}" target="_blank" rel="noopener">${esc((d.kind === 'manual' ? 'Руководство' : d.kind === 'tech' ? 'Техлист' : 'Документ') + ' PDF')} ↗</a>`); });
    }
    const body = `
      <div class="mp-head">
        <div class="mp-img"><img src="${esc(rec.img)}" alt="${esc(rec.model)}"></div>
        <div class="mp-head-main">
          <div class="rec-tags"><span class="tag"><i class="dot" style="background:${BRAND_DOT[rec.brand] || '#667085'}"></i>${esc(brandLabel(rec.brand))}</span><span class="tag outline">${esc(cat.name)}</span>${isSale(rec) ? '<span class="tag sale">Акция</span>' : ''}</div>
          <h2 class="mp-name">${esc(rec.model)}</h2>
          <div class="mp-price">${priceStr(rec, true)}</div>
          <p class="mp-lead">${esc(rec.highlight || '')}</p>
        </div>
      </div>
      <div class="mp-section"><h4>Характеристики</h4><dl class="mp-specs">${specs || '<div class="mp-spec"><dd>Характеристики уточняйте в карточке товара</dd></div>'}</dl></div>
      ${feats}${desc}
      <div class="mp-actions">
        <a class="btn btn-primary" href="${esc(rec.url)}" target="_blank" rel="noopener">Карточка на сайте ↗</a>
        <button class="btn" type="button" onclick="compareModel('${esc(rec.slug)}')">Сравнить с другой моделью</button>
        ${docs.join('')}
      </div>`;
    const m = $('#productModal');
    $('#productModalBody').innerHTML = body;
    m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const closeBtn = $('#productModalClose'); if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    const m = $('#productModal');
    if (!m) return;
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  window.openModel = openModel;

  // ---------------- Product card / row ----------------
  function cardSpecs(rec) {
    const cat = catOf(rec);
    const out = [];
    cat.fields.forEach(f => {
      if (out.length >= 6) return;
      if (f.key === 'price' || f.key === 'features') return;
      let v = specVal(rec, f.key);
      if (!v && f.key === 'flex' && rec.category === 'hobs') v = '';
      if (v) out.push({ label: f.label, value: v });
    });
    return out;
  }
  function modelCard(rec, opts) {
    opts = opts || {};
    const cat = catOf(rec);
    const specs = cardSpecs(rec);
    const sale = isSale(rec);
    const disc = (rec.old_price && rec.price) ? Math.round((1 - rec.price / rec.old_price) * 100) : null;
    const warn = rec.warn ? `<span class="tag warn">Сверьте вырез</span>` : '';
    const old = (rec.old_price && rec.price) ? `<span class="old">${fmt(rec.old_price)} BYN</span>` : '';
    const zones = rec.zones && rec.zones.length ? `<div class="zone-box"><div class="zone-box-head"><span>${rec.category === 'hobs' && rec.specs.kind === 'Индукция' ? 'Зоны нагрева' : 'Конфорки / зоны'}</span><span>${esc(rec.specs.zones_count || '')}</span></div>${rec.zones.map(z => `<div class="zone-simple">${esc(z)}</div>`).join('')}</div>` : '';
    const note = rec.note ? `<div class="rec-note ${rec.warn ? 'warn' : ''}">${esc(rec.note)}</div>` : '';
    const chips = (rec.chips || []).slice(0, 12);
    let docs = [];
    if (rec.manual_url) docs.push(`<a href="${esc(rec.manual_url)}" target="_blank" rel="noopener">${svg('file')}Руководство</a>`);
    if (rec.tech_url) docs.push(`<a href="${esc(rec.tech_url)}" target="_blank" rel="noopener">${svg('file')}Техлист</a>`);
    if (!rec.manual_url && !rec.tech_url && rec.docs && rec.docs.length) {
      const d = rec.docs.find(x => x.kind === 'manual') || rec.docs.find(x => x.href);
      if (d) docs.push(`<a href="${esc(d.href)}" target="_blank" rel="noopener">${svg('file')}PDF</a>`);
    }
    return `<article class="record-card ${opts.showCategory ? 'show-cat' : ''}">
      <div class="rec-head">
        <div class="rec-thumb"><img src="${esc(rec.img)}" alt="${esc(rec.model)}" loading="lazy"></div>
        <div class="rec-main">
          <div class="rec-title-row">
            <h3 class="rec-title"><span class="brand-prefix">${esc(brandLabel(rec.brand))}</span>${esc(rec.model)}</h3>
            <div class="rec-price"><b>${rec.price == null ? '—' : fmt(rec.price)}</b>${rec.price == null ? '' : '<small>BYN</small>'}${old}${rec.price == null ? '<small style="display:block">по запросу</small>' : ''}</div>
          </div>
          <div class="rec-tags">
            ${opts.showCategory ? `<span class="tag outline">${esc(cat.name)}</span>` : ''}
            <span class="tag"><i class="dot" style="background:${BRAND_DOT[rec.brand] || '#667085'}"></i>${esc(brandLabel(rec.brand))}</span>
            ${sale ? (rec.old_price && rec.price ? `<span class="tag sale">−${disc}%</span>` : '<span class="tag sale">Акция</span>') : ''}
            ${warn}
          </div>
        </div>
      </div>
      <div class="rec-body">
        <dl class="spec-grid">${specs.map(s => `<div class="spec-item"><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>
        ${note}${zones}
        ${chips.length ? `<div class="rec-chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
        <div class="rec-diff"><b>Коротко</b>${esc(rec.highlight || '')}</div>
      </div>
      <div class="rec-foot">
        <a href="${esc(rec.url)}" target="_blank" rel="noopener">${svg('ext')}Карточка на сайте</a>
        ${docs.join('')}
        <div class="rec-foot-actions">
          <button class="mini-btn" type="button" onclick="compareModel('${esc(rec.slug)}')">Сравнить</button>
          <button class="mini-btn primary" type="button" onclick="openModel('${esc(rec.slug)}')">Подробнее</button>
        </div>
      </div>
    </article>`;
  }

  function modelRow(rec, opts) {
    opts = opts || {};
    const cat = catOf(rec);
    const specs = cardSpecs(rec).slice(0, 4).map(s => `<b>${esc(s.label)}:</b> ${esc(s.value)}`).join(' · ');
    return `<div class="result-row">
      <div class="rr-thumb"><img src="${esc(rec.img)}" alt="${esc(rec.model)}" loading="lazy"></div>
      <div class="rr-main">
        <div class="rr-top">
          <button class="rr-name" type="button" onclick="openModel('${esc(rec.slug)}')">${esc(brandLabel(rec.brand))} ${esc(rec.model)}</button>
          <span class="rr-tag">${opts.showCategory ? `<span class="tag outline">${esc(cat.name)}</span>` : ''} ${esc(rec.brand) === 'Schtoff' ? '' : ''}</span>
          <span class="rr-price">${priceStr(rec, false)}${rec.old_price && rec.price ? ` <span class="old">${fmt(rec.old_price)}</span>` : ''}</span>
        </div>
        <div class="rr-specs">${specs}</div>
        <div class="rr-why">${esc(rec.highlight || '')}</div>
      </div>
      <div class="rr-actions">
        <button class="btn btn-sm" type="button" onclick="compareModel('${esc(rec.slug)}')">Сравнить</button>
        <button class="btn btn-sm" type="button" onclick="openModel('${esc(rec.slug)}')">Открыть</button>
      </div>
    </div>`;
  }

  // ---------------- Sidebar / tabs ----------------
  function toggleSidebar(force) {
    const sb = $('#sidebar');
    if (!sb) return;
    const open = (typeof force === 'boolean') ? force : !sb.classList.contains('is-open');
    sb.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    const ov = $('#sidebarOverlay'); if (ov) ov.classList.toggle('is-open', open);
    const btn = $('#navToggle'); if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  window.toggleSidebar = toggleSidebar;

  let TABS = [];
  let PANELS = [];
  function activateTab(name, opts) {
    opts = opts || {};
    const target = TABS.find(t => t.dataset.tab === name) || TABS.find(t => t.dataset.tab === 'overview');
    if (!target) return;
    name = target.dataset.tab;
    TABS.forEach(t => {
      const on = t === target;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    PANELS.forEach(p => p.classList.toggle('is-active', p.id === 'tab-' + name));
    const crumb = $('#crumb'); if (crumb) crumb.textContent = target.dataset.label || target.textContent.trim();
    toggleSidebar(false);
    if (opts.updateHash !== false) { try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; } }
    if (opts.scroll !== false) window.scrollTo(0, 0);
    if (name === 'compare') renderCompare();
  }
  window.activateTab = activateTab;

  // ---------------- Overview ----------------
  function initOverview() {
    const prices = RECORDS.map(r => r.price).filter(v => v != null);
    const brands = Array.from(new Set(RECORDS.map(r => r.brand).filter(Boolean))).sort((a, b) => (a === 'Schtoff' ? -1 : b === 'Schtoff' ? 1 : a.localeCompare(b, 'ru')));
    const schtoffCount = RECORDS.filter(r => r.brand === 'Schtoff').length;
    $('#overviewKpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Всего товаров</div><div class="kpi-value">${RECORDS.length}</div><div class="kpi-meta">весь каталог schtoff.by</div></div>
      <div class="kpi"><div class="kpi-label">Категорий</div><div class="kpi-value">${CAT_KEYS.length}</div><div class="kpi-meta">от плит до смесителей и фильтров</div></div>
      <div class="kpi"><div class="kpi-label"><i class="dot red"></i>Бренд SCHTOFF</div><div class="kpi-value">${schtoffCount}</div><div class="kpi-meta">+ ${RECORDS.length - schtoffCount} товаров ELLECI, CATA и др.</div></div>
      <div class="kpi"><div class="kpi-label">Цены</div><div class="kpi-value">${fmt(Math.min(...prices))} – ${fmt(Math.max(...prices))}</div><div class="kpi-meta">BYN · есть позиции «по запросу»</div></div>`;
    $('#overviewCats').innerHTML = CAT_KEYS.map(key => {
      const cat = CATS[key]; const n = byCat(key).length;
      return `<button class="cat-card" type="button" onclick="activateTab('cat-${key}')">
        <div class="cat-card-top"><span class="cat-ico">${CAT_ICONS[key] || ''}</span><span class="cat-card-name">${esc(cat.plural)}</span><span class="cat-card-count">${n}</span></div>
        <p>${esc(cat.one)}</p>
        <div class="cat-card-foot"><span>${cat.fields.length} параметров</span><span class="go">Открыть →</span></div>
      </button>`;
    }).join('');
    const q = [['compare', 'Сравнить 2 модели'], ['guide', 'Как выбрать — новичку'], ['glossary', 'Словарь терминов'], ['faq', 'Вопросы и фразы'], ['table', 'Все товары таблицей'], ['hobs', 'Варочные поверхности'], ['hoods', 'Вытяжки'], ['microwaves', 'Микроволновки'], ['dishwashers', 'Посудомойки']];
    $('#quickLinks').innerHTML = q.map(([tab, label]) => `<button class="quick-link" type="button" onclick="activateTab('${tab.startsWith('hobs') || ['hoods','microwaves','dishwashers'].includes(tab) ? 'cat-' + tab : tab}')">${label}</button>`).join('');
  }

  // ---------------- Catalog pages ----------------
  const catState = {};
  function brandChips(list) {
    const cnt = {};
    list.forEach(r => { const b = r.brand || ''; cnt[b] = (cnt[b] || 0) + 1; });
    const order = ['Schtoff', 'ELLECI', 'CATA', 'Ciarko', 'EDESA', ''];
    const brands = Object.keys(cnt).sort((a, b) => {
      let ia = order.indexOf(a), ib = order.indexOf(b);
      if (ia < 0) ia = 50; if (ib < 0) ib = 50;
      return ia - ib || a.localeCompare(b, 'ru');
    });
    return [`<button class="seg-btn is-active" data-brand="all" type="button">Все <b>${list.length}</b></button>`]
      .concat(brands.map(b => `<button class="seg-btn" data-brand="${esc(b)}" type="button">${esc(b === '' ? 'Без бренда' : brandLabel(b))} <b>${cnt[b]}</b></button>`)).join('');
  }
  function categoryPageHTML(key) {
    const cat = CATS[key]; const list = byCat(key);
    const terms = cat.fields.filter(f => f.key !== 'price').map(f => `<div><b>${esc(f.label)}</b>${esc(f.hint)}</div>`).join('');
    return `<div class="page-head">
        <div><h1>${esc(cat.plural)} <span class="count">${list.length}</span></h1><p class="sub">${esc(cat.one)}</p></div>
        <div class="head-actions"><button class="btn" type="button" onclick="compareFirst('${key}')">Сравнить две модели</button></div>
      </div>
      <div class="panel help-panel"><div class="panel-body">
        <div class="help-grid">
          <div class="help-block"><h3>Что это простыми словами</h3><p>${esc(cat.one)}</p></div>
          <div class="help-block"><h3>Что спросить у покупателя</h3><p>${esc(cat.ask)}</p></div>
        </div>
        <details class="terms-box"><summary>Что означают параметры ${svg('chev')}</summary><div class="terms-mini">${terms}</div></details>
      </div></div>
      <div class="toolbar"><div class="filter-seg" data-role="brandSeg">${brandChips(list)}</div></div>
      <div class="toolbar">
        <div class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg><input class="input" data-role="catSearch" type="search" placeholder="Поиск по категории: название, функция, цвет…"></div>
        <span class="result-note" data-role="catNote">…</span>
      </div>
      <div class="cards-grid" data-role="catGrid"></div>`;
  }
  function renderCategory(key) {
    const panel = document.getElementById('tab-cat-' + key);
    if (!panel) return;
    const st = catState[key] || (catState[key] = { brand: 'all', q: '' });
    const grid = $('[data-role="catGrid"]', panel); const note = $('[data-role="catNote"]', panel);
    if (!grid) return;
    const q = st.q.trim().toLowerCase();
    const list = byCat(key).filter(r => (st.brand === 'all' || (st.brand === '' ? !r.brand : r.brand === st.brand)) && (!q || matchesHay(r, q))).sort(sortPrice);
    grid.innerHTML = list.length ? list.map(r => modelCard(r, { showCategory: false })).join('') : '<div class="empty" style="grid-column:1/-1"><b>Ничего не нашлось</b>Измените запрос или сбросьте фильтр по бренду.</div>';
    if (note) note.textContent = `Показано ${list.length} из ${byCat(key).length}`;
  }
  function initCatalog() {
    const nav = $('#catalogNav'); const host = $('#categoryPanels');
    CAT_KEYS.forEach(key => {
      const cat = CATS[key]; const list = byCat(key);
      const btn = document.createElement('button');
      btn.className = 'tab nav-item'; btn.type = 'button'; btn.setAttribute('role', 'tab');
      btn.dataset.tab = 'cat-' + key; btn.dataset.label = cat.plural;
      btn.innerHTML = `<span class="nav-ico">${CAT_ICONS[key] || ''}</span><span class="nav-txt">${esc(NAV_NAMES[key] || cat.plural)}</span><span class="nav-count">${list.length}</span>`;
      nav.appendChild(btn);
      const sec = document.createElement('section'); sec.className = 'tab-panel'; sec.id = 'tab-cat-' + key; sec.setAttribute('role', 'tabpanel');
      sec.innerHTML = categoryPageHTML(key);
      host.appendChild(sec);
      catState[key] = { brand: 'all', q: '' };
      const panel = sec;
      $$('[data-role="brandSeg"] .seg-btn', panel).forEach(b => b.addEventListener('click', () => {
        catState[key].brand = b.dataset.brand;
        $$('[data-role="brandSeg"] .seg-btn', panel).forEach(x => x.classList.toggle('is-active', x === b));
        renderCategory(key);
      }));
      const inp = $('[data-role="catSearch"]', panel);
      if (inp) inp.addEventListener('input', () => { catState[key].q = inp.value; renderCategory(key); });
      renderCategory(key);
    });
    // guide page
    const gc = $('#guideCats');
    if (gc) gc.innerHTML = CAT_KEYS.map(key => {
      const cat = CATS[key]; const n = byCat(key).length;
      return `<div class="guide-cat">
        <h3><span class="cat-ico" style="width:26px;height:26px;border-radius:7px">${CAT_ICONS[key] || ''}</span>${esc(cat.plural)} <span class="cnt">${n}</span><button class="open-cat" type="button" onclick="activateTab('cat-${key}')">Открыть категорию →</button></h3>
        <p>${esc(cat.one)}</p>
        <p class="ask"><b>Что спросить:</b> ${esc(cat.ask.replace(/^Спросите:\s*/i, ''))}</p>
      </div>`;
    }).join('');
  }

  // ---------------- Compare ----------------
  const cmp = { cat: 'hobs', a: 'h6001c02is-black', b: 'h6001c15is-black', onlyDiff: false };
  function cmpFillModels() {
    const list = byCat(cmp.cat).sort(sortPrice);
    const selA = $('#cmpA'), selB = $('#cmpB');
    const opts = list.map(r => `<option value="${esc(r.slug)}">${esc(brandLabel(r.brand))} ${esc(r.model)} — ${esc(priceStr(r, false))}</option>`).join('');
    selA.innerHTML = opts; selB.innerHTML = opts;
    const slugs = list.map(r => r.slug);
    if (!slugs.includes(cmp.a)) cmp.a = slugs[0];
    if (!slugs.includes(cmp.b) || cmp.b === cmp.a) cmp.b = slugs.find(s => s !== cmp.a) || cmp.a;
    selA.value = cmp.a; selB.value = cmp.b;
  }
  function pickDefaultPair(cat) {
    const list = byCat(cat).sort(sortPrice);
    const sch = list.filter(r => r.brand === 'Schtoff');
    const pool = sch.length >= 2 ? sch : list;
    return [pool[0] ? pool[0].slug : null, (pool[1] || pool[0]) ? (pool[1] || pool[0]).slug : null];
  }
  function setCompareCategory(cat) {
    cmp.cat = cat;
    if (cat === 'hobs' && bySlug('h6001c02is-black') && bySlug('h6001c15is-black')) {
      cmp.a = 'h6001c02is-black'; cmp.b = 'h6001c15is-black';
    } else {
      const p = pickDefaultPair(cat); cmp.a = p[0]; cmp.b = p[1];
    }
    $('#cmpCat').value = cat;
    cmpFillModels();
    renderCompare();
  }
  function diffNote(valA, valB) {
    const na = (valA.match(/\d+(?:[.,]\d+)?/g) || []), nb = (valB.match(/\d+(?:[.,]\d+)?/g) || []);
    if (na.length === 1 && nb.length === 1) {
      const a = parseFloat(na[0].replace(',', '.')), b = parseFloat(nb[0].replace(',', '.'));
      if (!isNaN(a) && !isNaN(b) && a !== b) {
        const unitM = valA.match(/([а-яa-z%]+(?:\/[а-яa-z]+)?)\s*$/i) || valB.match(/([а-яa-z%]+(?:\/[а-яa-z]+)?)\s*$/i);
        const unit = unitM ? unitM[1] : '';
        const d = b - a;
        return `У модели B ${d > 0 ? 'больше' : 'меньше'} на ${fmt(Math.abs(Math.round(d * 100) / 100))}${unit ? ' ' + unit : ''}`;
      }
    }
    if (!valA) return 'У модели A параметр не указан';
    if (!valB) return 'У модели B параметр не указан';
    return 'Значения различаются';
  }
  function renderCompare() {
    if (!$('#cmpTable')) return;
    const recA = bySlug(cmp.a), recB = bySlug(cmp.b);
    const cat = CATS[cmp.cat];
    if (!recA || !recB || !cat) return;
    $('#cmpCat').value = cmp.cat;
    $('#cmpA').value = cmp.a; $('#cmpB').value = cmp.b;
    const headHTML = (r, side) => {
      const s = side === 'A' ? 'A' : 'B';
      return `<div class="cmp-head cmp-head-${side.toLowerCase()}">
        <div class="cmp-thumb"><img src="${esc(r.img)}" alt="${esc(r.model)}"></div>
        <div class="cmp-head-main">
          <div class="cmp-side-label"><span class="cmp-side-dot"></span>Модель ${s}</div>
          <div class="cmp-head-name">${esc(brandLabel(r.brand))} ${esc(r.model)}</div>
          <div class="cmp-head-meta">${esc(catOf(r).name)} · ${esc(r.brand)}</div>
          <div class="cmp-head-price">${esc(priceStr(r, true))}</div>
          <div class="cmp-head-links">
            <button type="button" onclick="openModel('${esc(r.slug)}')">Подробнее о модели</button>
            <a href="${esc(r.url)}" target="_blank" rel="noopener">Карточка на сайте ↗</a>
          </div>
        </div>
      </div>`;
    };
    $('#cmpHeads').innerHTML = headHTML(recA, 'A') + headHTML(recB, 'B');
    $('#cmpThA').textContent = brandLabel(recA.brand) + ' ' + recA.model;
    $('#cmpThB').textContent = brandLabel(recB.brand) + ' ' + recB.model;
    const rows = [];
    cat.fields.forEach(f => {
      const va = fieldValue(recA, f.key), vb = fieldValue(recB, f.key);
      if (!va && !vb) return;
      const same = normCmp(va) === normCmp(vb) || (!va && !vb);
      rows.push({ f, va, vb, same });
    });
    const diffs = rows.filter(r => !r.same);
    const sameRows = rows.filter(r => r.same);
    const shown = cmp.onlyDiff ? diffs : rows;
    $('#cmpCount').textContent = `${rows.length} ${plural(rows.length, ['параметр', 'параметра', 'параметров'])} · отличий: ${diffs.length}`;
    const tbody = $('#cmpTable tbody');
    if (!shown.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="padding:22px 14px;color:var(--muted);font-size:12.5px">${cmp.onlyDiff && !diffs.length ? 'По основным параметрам модели полностью совпадают — снимите галочку «Показывать только отличия», чтобы увидеть все характеристики.' : 'Нет данных для сравнения.'}</td></tr>`;
    } else {
      tbody.innerHTML = shown.map(r => {
        const note = r.same ? `<span class="same-flag">Одинаково</span> ${esc(r.va)}` : `<span class="diff-flag">Отличается</span><br>${esc(diffNote(r.va, r.vb))}`;
        return `<tr class="${r.same ? 'is-same' : 'is-diff'}">
          <td class="cmp-param"><b>${esc(r.f.label)}</b><span>${esc(r.f.hint)}</span></td>
          <td class="cmp-val ${!r.va ? 'empty' : ''}">${esc(r.va || '—')}</td>
          <td class="cmp-val ${!r.vb ? 'empty' : ''}">${esc(r.vb || '—')}</td>
          <td class="cmp-note">${note}</td>
        </tr>`;
      }).join('');
    }
    const nameA = brandLabel(recA.brand) + ' ' + recA.model, nameB = brandLabel(recB.brand) + ' ' + recB.model;
    let sum = `<div class="panel-head"><h2>Чем отличается ${esc(nameA)} от ${esc(nameB)}</h2><span class="ph-meta">${diffs.length} ${plural(diffs.length, ['отличие', 'отличия', 'отличий'])}</span></div><div class="panel-body">`;
    if (diffs.length) {
      const top = diffs.slice(0, 10);
      sum += `<ul>${top.map(r => {
        const a = r.va || 'не указано', b = r.vb || 'не указано';
        return `<li><b>${esc(r.f.label)}:</b> ${esc(nameA)} — «${esc(a)}», ${esc(nameB)} — «${esc(b)}» <span style="color:var(--muted)">(${esc(diffNote(r.va, r.vb))})</span></li>`;
      }).join('')}</ul>`;
      if (diffs.length > top.length) sum += `<div class="same-line">Ещё ${diffs.length - top.length} ${plural(diffs.length - top.length, ['отличие', 'отличия', 'отличий'])} — в таблице ниже. Снимите галочку «Только отличия», чтобы увидеть все параметры.</div>`;
    } else {
      sum += `<div class="notice">${svg('info')}<div><b>По основным параметрам модели совпадают.</b> Смотрите на цену, бренд, комплектацию и внешний вид — откройте карточки товара.</div></div>`;
    }
    if (sameRows.length) {
      sum += `<div class="same-line"><b>Одинаково:</b> ${sameRows.slice(0, 8).map(r => `${esc(r.f.label)} — ${esc(r.va)}`).join(' · ')}${sameRows.length > 8 ? ` · и ещё ${sameRows.length - 8}` : ''}</div>`;
    }
    sum += `</div>`;
    $('#cmpSummary').innerHTML = sum;
  }
  function initCompare() {
    const selCat = $('#cmpCat');
    if (!selCat) return;
    selCat.innerHTML = CAT_KEYS.map(k => `<option value="${k}">${esc(CATS[k].plural)}</option>`).join('');
    selCat.value = cmp.cat;
    const valid = (cmp.cat === 'hobs' && bySlug('h6001c02is-black') && bySlug('h6001c15is-black'));
    if (!valid) { const p = pickDefaultPair(cmp.cat); cmp.a = p[0]; cmp.b = p[1]; }
    cmpFillModels();
    selCat.addEventListener('change', () => setCompareCategory(selCat.value));
    $('#cmpA').addEventListener('change', e => { cmp.a = e.target.value; if (cmp.b === cmp.a) { const other = byCat(cmp.cat).find(r => r.slug !== cmp.a); if (other) cmp.b = other.slug; } cmpFillModels(); renderCompare(); });
    $('#cmpB').addEventListener('change', e => { cmp.b = e.target.value; if (cmp.b === cmp.a) { const other = byCat(cmp.cat).find(r => r.slug !== cmp.a); if (other) cmp.a = other.slug; } cmpFillModels(); renderCompare(); });
    $('#cmpSwap').addEventListener('click', () => { const t = cmp.a; cmp.a = cmp.b; cmp.b = t; cmpFillModels(); renderCompare(); });
    $('#cmpOnlyDiff').addEventListener('change', e => { cmp.onlyDiff = e.target.checked; renderCompare(); });
    $$('.cmp-presets [data-preset]').forEach(b => b.addEventListener('click', () => setCompareCategory(b.dataset.preset)));
    renderCompare();
  }
  function compareModel(slug) {
    const rec = bySlug(slug); if (!rec) return;
    const sameCat = cmp.cat === rec.category;
    let other = sameCat && cmp.b !== slug ? bySlug(cmp.b) : null;
    if (!other || other.category !== rec.category || other.slug === slug) {
      const list = byCat(rec.category).sort(sortPrice);
      other = list.find(r => r.slug !== slug && r.brand === rec.brand) || list.find(r => r.slug !== slug) || null;
    }
    cmp.cat = rec.category; cmp.a = slug; cmp.b = other ? other.slug : slug;
    const selCat = $('#cmpCat'); if (selCat) selCat.value = cmp.cat;
    cmpFillModels(); renderCompare();
    activateTab('compare');
  }
  window.compareModel = compareModel;
  function compareFirst(cat) { setCompareCategory(cat); activateTab('compare'); }
  window.compareFirst = compareFirst;

  // ---------------- Picker ----------------
  const picker = { cat: 'all', brand: 'all', max: 8600, sale: false, schtoff: false, q: '', sort: 'price_asc' };
  function brandOptionsFor(cat) {
    const list = cat === 'all' ? RECORDS : byCat(cat);
    const cnt = {}; list.forEach(r => { const b = r.brand || ''; cnt[b] = (cnt[b] || 0) + 1; });
    const order = ['Schtoff', 'ELLECI', 'CATA', 'Ciarko', 'EDESA', ''];
    const brands = Object.keys(cnt).sort((a, b) => {
      let ia = order.indexOf(a), ib = order.indexOf(b); if (ia < 0) ia = 50; if (ib < 0) ib = 50;
      return ia - ib || a.localeCompare(b, 'ru');
    });
    return `<option value="all">Все бренды</option>` + brands.map(b => `<option value="${esc(b)}">${esc(b === '' ? 'Без бренда' : brandLabel(b))} (${cnt[b]})</option>`).join('');
  }
  function applyPicker() {
    const max = picker.max, atMax = max >= 8600;
    const budgetOut = $('#pBudgetOut');
    if (budgetOut) budgetOut.textContent = atMax ? 'без ограничений' : 'до ' + fmt(max) + ' BYN';
    const q = picker.q.trim().toLowerCase();
    let list = RECORDS.filter(r => {
      if (picker.cat !== 'all' && r.category !== picker.cat) return false;
      if (picker.brand !== 'all' && (r.brand || '') !== picker.brand) return false;
      if (picker.sale && !isSale(r)) return false;
      if (picker.schtoff && r.brand !== 'Schtoff') return false;
      if (r.price != null && r.price > max) return false;
      if (r.price == null && !atMax) return false;
      if (q && !matchesHay(r, q)) return false;
      return true;
    });
    if (picker.sort === 'price_asc') list.sort(sortPrice);
    else if (picker.sort === 'price_desc') list.sort((a, b) => (b.price == null ? -1 : b.price) - (a.price == null ? -1 : a.price) || String(a.model).localeCompare(String(b.model), 'ru'));
    else list.sort((a, b) => String(a.model).localeCompare(String(b.model), 'ru'));
    const cnt = $('#pickerCount'); if (cnt) cnt.textContent = `${list.length} ${plural(list.length, ['товар', 'товара', 'товаров'])}`;
    const res = $('#pickerResults');
    if (res) res.innerHTML = list.length ? list.map(r => modelRow(r, { showCategory: true })).join('') : '<div class="empty"><b>Ничего не нашлось</b>Попробуйте поднять бюджет, выбрать другую категорию или сбросить фильтры.</div>';
  }
  function initPicker() {
    const catSel = $('#pCat'); if (!catSel) return;
    catSel.innerHTML = '<option value="all">Все категории</option>' + CAT_KEYS.map(k => `<option value="${k}">${esc(CATS[k].plural)} (${byCat(k).length})</option>`).join('');
    const brandSel = $('#pBrand'); brandSel.innerHTML = brandOptionsFor('all');
    catSel.addEventListener('change', () => {
      picker.cat = catSel.value; picker.brand = 'all';
      brandSel.innerHTML = brandOptionsFor(picker.cat); brandSel.value = 'all'; applyPicker();
    });
    brandSel.addEventListener('change', () => { picker.brand = brandSel.value; applyPicker(); });
    $('#pBudget').addEventListener('input', e => { picker.max = Number(e.target.value); applyPicker(); });
    $('#pSale').addEventListener('change', e => { picker.sale = e.target.checked; applyPicker(); });
    $('#pSchtoff').addEventListener('change', e => { picker.schtoff = e.target.checked; applyPicker(); });
    $('#pSearch').addEventListener('input', e => { picker.q = e.target.value; applyPicker(); });
    $('#pSort').addEventListener('change', e => { picker.sort = e.target.value; applyPicker(); });
    $('#pReset').addEventListener('click', () => {
      picker.cat = 'all'; picker.brand = 'all'; picker.max = 8600; picker.sale = false; picker.schtoff = false; picker.q = ''; picker.sort = 'price_asc';
      catSel.value = 'all'; brandSel.innerHTML = brandOptionsFor('all'); brandSel.value = 'all';
      $('#pBudget').value = 8600; $('#pSale').checked = false; $('#pSchtoff').checked = false; $('#pSearch').value = ''; $('#pSort').value = 'price_asc';
      applyPicker();
    });
    applyPicker();
  }

  // ---------------- Glossary ----------------
  const GLOSSARY_EXTRA = [
    { term: 'Flex Zone', cat: 'Варочные поверхности', def: 'Две соседние зоны индукционной панели объединяются в одну большую — под длинный противень, утятницу или рыбу. У некоторых моделей таких зон две (слева и справа).', say: 'Можно положить один большой противень или две кастрюли — панель сама определит посуду.' },
    { term: 'Booster (бустер)', cat: 'Варочные поверхности', def: 'Режим ускоренного нагрева на максимальной мощности. Через некоторое время зона возвращается к обычной мощности.', say: 'Нужно быстро вскипятить воду — включаете Booster, потом панель сама возвращается к обычному нагреву.' },
    { term: 'Шеф-повар / Мультишеф', cat: 'Варочные поверхности', def: '3 автоматических температурных режима: разморозка, поддержание тепла, томление. Точные температуры зависят от модели.', say: 'Выбираете режим — панель сама держит нужную температуру, ничего не пригорает и не убегает.' },
    { term: 'Поддержание тепла', cat: 'Варочные поверхности', def: 'Готовое блюдо остаётся тёплым: обычно 60–80 °C, у отдельных моделей 42–45 °C или до 2 часов при ~70 °C.', say: 'Приготовили первое и переключили на поддержание — суп ждёт семью горячим.' },
    { term: 'Stop & Go (пауза)', cat: 'Варочные поверхности', def: 'Временная остановка нагрева с сохранением всех настроек. Повторное нажатие продолжает готовку.', say: 'Позвонили в дверь — нажали паузу, вернулись и продолжили с теми же настройками.' },
    { term: 'Автоопределение посуды', cat: 'Варочные поверхности', def: 'Индукционная зона включается только тогда, когда на ней стоит подходящая магнитная посуда. Убрали кастрюлю — нагрев прекращается.', say: 'Без кастрюли ничего не греется — это дополнительная безопасность и экономия.' },
    { term: 'Газ-контроль', cat: 'Варочные поверхности', def: 'Автоматически перекрывает подачу газа, если пламя погасло (ветер, залили, нет тяги). Есть у всех газовых панелей в каталоге.', say: 'Пламя погасло — газ перекрыт, утечки не будет. Есть во всех наших газовых панелях.' },
    { term: 'Электроподжиг', cat: 'Варочные поверхности', def: 'Розжиг горелки искрой при повороте ручки — спички и зажигалки не нужны.', say: 'Повернули ручку — горелка зажглась сама.' },
    { term: 'Тройная корона / WOK / турбогорелка', cat: 'Варочные поверхности', def: 'Мощная горелка 3,4 кВт с несколькими рядами пламени. Быстро нагревает вок, большую сковороду или чайник.', say: 'Это самая мощная горелка — 3,4 кВт, удобно быстро обжаривать и кипятить большие объёмы.' },
    { term: 'Трёхуровневые конфорки', cat: 'Варочные поверхности', def: 'Можно менять размер пламени под диаметр посуды: маленький ковшик не перегревается, большая сковорода прогревается равномерно.', say: 'Под маленькую кастрюлю — маленькое пламя, под сковороду — большое: удобнее и экономнее.' },
    { term: 'Hob2Hood', cat: 'Вытяжки', def: 'Беспроводная связь варочной панели с совместимой вытяжкой: панель передаёт мощность и число включённых зон, вытяжка сама меняет скорость.', say: 'Включили зону — вытяжка сама подстроилась. Работает только с совместимой вытяжкой.' },
    { term: 'Отвод или рециркуляция', cat: 'Вытяжки', def: 'Отвод — воздух уходит по трубе в вентиляцию (нужен воздуховод). Рециркуляция — воздух очищается угольным фильтром и возвращается в кухню (труба не нужна).', say: 'Если нет возможности вывести трубу — берём режим рециркуляции и угольный фильтр.' },
    { term: 'Угольный фильтр', cat: 'Вытяжки', def: 'Расходник для режима рециркуляции: очищает воздух от запахов. Обычно меняется раз в 3–6 месяцев, не моется.', say: 'Для работы без отвода нужен угольный фильтр — он задерживает запахи.' },
    { term: 'Жировой фильтр', cat: 'Вытяжки', def: 'Металлическая сетка, которая задерживает жир. Снимается и моется в тёплой воде с моющим средством.', say: 'Жировой фильтр снимается и моется — главное вовремя чистить.' },
    { term: 'Производительность вытяжки, м³/ч', cat: 'Вытяжки', def: 'Сколько кубометров воздуха вытяжка прокачивает за час. Для обычной кухни 6–10 м² достаточно 600–800 м³/ч, для большой или газовой плиты — 1000–1300+.', say: 'Чем больше цифра — тем быстрее вытяжка убирает пар и запахи.' },
    { term: 'Конвекция', cat: 'Духовые шкафы', def: 'Вентилятор внутри шкафа гонит горячий воздух по кругу — блюда пропекаются равномернее и быстрее, можно готовить на двух уровнях сразу.', say: 'Конвекция — это равномерный нагрев: печенье и пироги не подгорают снизу.' },
    { term: 'AquaClean / AquaSmart', cat: 'Духовые шкафы', def: 'Режим лёгкой очистки: на дно камеры наливают воду с моющим средством, шкаф нагревает её и загрязнения легче отмыть.', say: 'Грязь не придётся отскабливать — залили воду, включили очистку и протёрли.' },
    { term: 'Self Cleaning', cat: 'Духовые шкафы', def: 'Очистка высокой температурой: остатки жира выгорают в порошок, который потом вытирают. Встречается у части духовых шкафов.', say: 'Шкаф сам выжигает жир при высокой температуре — остаётся протереть.' },
    { term: 'Телескопические направляющие', cat: 'Духовые шкафы', def: 'Противень выезжает вместе с направляющими — удобно и безопасно доставать горячее, ничего не опрокидывается.', say: 'Противень выезжает на себя — не нужно лезть руками в горячую духовку.' },
    { term: 'Микроволны (СВЧ)', cat: 'Микроволновые печи', def: 'Электромагнитные волны, которые нагревают воду и жир в продуктах. Мощность СВЧ 700–900 Вт — от неё зависит скорость разогрева.', say: '900 Вт разогревает быстрее, чем 700 Вт.' },
    { term: 'Гриль в микроволновке', cat: 'Микроволновые печи', def: 'Нагревательный элемент сверху, который даёт корочку. Может работать отдельно или вместе с микроволнами (комби-режим).', say: 'С грилем можно не только разогреть, но и запечь бутерброд или курицу.' },
    { term: 'Комплект посуды', cat: 'Посудомоечные машины', def: 'Условный набор: тарелки, чашки, столовые приборы на одного человека. Посудомойка на 10 комплектов — для 2–3 человек, на 14 — для 4–5.', say: '14 комплектов — это большая семья или запас на приём гостей.' },
    { term: 'Класс энергоэффективности A+++', cat: 'Посудомоечные машины', def: 'Показывает, сколько электричества расходует техника. A+++ — самый экономичный класс, A — базовый.', say: 'A+++ — самая экономная по электричеству, разница видна по счетам за год.' },
    { term: 'Луч на полу', cat: 'Посудомоечные машины', def: 'Световая точка на полу, которая показывает, сколько осталось времени и когда мойка закончит работу.', say: 'Не нужно открывать дверцу и смотреть — луч на полу сам скажет, что всё готово.' },
    { term: 'Половинная загрузка', cat: 'Посудомоечные машины', def: 'Программа для мойки половины загрузки: экономит воду и время, когда посуды немного.', say: 'Посулы мало — включаем половинную загрузку и не переплачиваем за воду.' },
    { term: 'Granitek / Metaltek / Keratek', cat: 'Мойки', def: 'Композитные материалы для кухонных моек: держат цвет, устойчивы к царапинам и меньше шумят при наборе воды. Цвета подбираются под столешницу.', say: 'Композитная мойка не гремит и не темнеет, как обычная нержавейка.' },
    { term: 'PVD-покрытие', cat: 'Мойки', def: 'Специальное вакуумное покрытие для стали и смесителей: даёт цвет (чёрный, розовое золото, графит) и защищает от царапин.', say: 'PVD — прочное цветное покрытие, которое не слезает при обычном уходе.' },
    { term: 'Крыло для сушки', cat: 'Мойки', def: 'Рифлёная площадка сбоку мойки, на которую ставят вымытую посуду, чтобы стекла вода.', say: 'С крылом посуда сохнет прямо у мойки, не занимая столешницу.' },
    { term: 'Коландер', cat: 'Мойки', def: 'Съёмная вставка-дуршлаг в мойку для мытья или сушки овощей, фруктов и посуды.', say: 'Коландер удобно вставить в мойку и мыть овощи или ополаскивать посуду.' },
    { term: 'Керамический картридж', cat: 'Смесители', def: 'Внутренний механизм смесителя, который регулирует напор и температуру. Керамика ходит годами без люфта и капель.', say: 'Керамический картридж — надёжный механизм, служит долго и не течёт.' },
    { term: 'Обратный клапан', cat: 'Вентиляторы', def: 'Заслонка в вентиляторе, которая не даёт воздуху и запахам идти из вентиляции обратно в комнату.', say: 'Обратный клапан закрывает выход, когда вентилятор выключен — соседские запахи не зайдут.' },
    { term: 'Степень защиты IPx4', cat: 'Вентиляторы', def: 'Защита от брызг воды, падающих под любым углом. Для ванной и санузла — подходящий минимум.', say: 'IPx4 — можно ставить в ванной, брызги ему не страшны.' }
  ];
  let glossEntries = [];
  let glossCat = 'all';
  let glossQ = '';
  function initGlossary() {
    const seen = new Set();
    const entries = [];
    GLOSSARY_EXTRA.forEach(e => { entries.push({ term: e.term, cat: e.cat, catKey: '', def: e.def, say: e.say || '', extra: true }); });
    CAT_KEYS.forEach(key => {
      const cat = CATS[key];
      cat.fields.forEach(f => {
        if (f.key === 'price') return;
        const sig = (f.label + '|' + key).toLowerCase();
        if (seen.has(sig)) return; seen.add(sig);
        entries.push({ term: f.label, cat: cat.plural, catKey: key, def: f.hint, say: '', extra: false });
      });
    });
    glossEntries = entries;
    const catsEl = $('#glossCats');
    if (!catsEl) return;
    catsEl.innerHTML = `<button class="seg-btn is-active" data-gcat="all" type="button">Все</button><button class="seg-btn" data-gcat="__extra" type="button">Основные термины</button>` +
      CAT_KEYS.map(k => `<button class="seg-btn" data-gcat="${k}" type="button">${esc(CATS[k].plural)}</button>`).join('');
    catsEl.addEventListener('click', e => {
      const b = e.target.closest('.seg-btn'); if (!b) return;
      glossCat = b.dataset.gcat;
      $$('.seg-btn', catsEl).forEach(x => x.classList.toggle('is-active', x === b));
      renderGlossary();
    });
    $('#glossSearch').addEventListener('input', e => { glossQ = e.target.value; renderGlossary(); });
    renderGlossary();
  }
  function renderGlossary() {
    const listEl = $('#glossList'); if (!listEl) return;
    const q = glossQ.trim().toLowerCase();
    const list = glossEntries.filter(e => {
      if (glossCat === '__extra' && !e.extra) return false;
      if (glossCat !== 'all' && glossCat !== '__extra' && e.catKey !== glossCat) return false;
      if (q && !(e.term + ' ' + e.def + ' ' + e.cat + ' ' + (e.say || '')).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (b.extra ? 1 : 0) - (a.extra ? 1 : 0) || a.cat.localeCompare(b.cat, 'ru') || a.term.localeCompare(b.term, 'ru'));
    const cnt = $('#glossCount'); if (cnt) cnt.textContent = `${list.length} ${plural(list.length, ['термин', 'термина', 'терминов'])}`;
    listEl.innerHTML = list.length ? list.map(e => `<div class="gloss-row"><h3>${esc(e.term)}<span class="cat-tag">${esc(e.cat)}</span></h3><div class="what">${esc(e.def)}</div>${e.say ? `<div class="say"><b>Сказать покупателю:</b> ${esc(e.say)}</div>` : ''}</div>`).join('') : '<div class="empty" style="grid-column:1/-1;border:0"><b>Термин не найден</b>Попробуйте другое слово или выберите «Все».</div>';
  }

  // ---------------- FAQ & scripts ----------------
  const FAQ = [
    ['Чем газ отличается от индукции?', 'Газ греет посуду открытым пламенем: привычные ручки, любая посуда, дешевле. Индукция греет магнитным полем прямо в дне посуды: быстрее, ровнее, поверхность не нагревается без кастрюли, легче в уходе. Но нужна магнитная посуда и розетка.'],
    ['Какая посуда нужна для индукции?', 'Только с магнитным дном: чугун, сталь, эмалированная сталь. Проверка простая — приложите магнит ко дну: прилип — подойдёт. Алюминий, медь без магнитного слоя, стекло и керамика не подойдут.'],
    ['Что будет, если отключат электричество?', 'Газовая панель продолжит работать: электроподжиг нужен только для розжига, при его отсутствии горелку можно зажечь спичкой. Индукция без электричества не работает.'],
    ['Как понять, влезет ли панель или мойка?', 'Сравнивайте не только ширину, но и вырез (отверстие в столешнице) или нишу. У 60-см варочных вырез может быть 552×470, 555×480, 560×490, 560×500 или 553×495 мм. Точные цифры — в карточке товара и в сравнении.'],
    ['Чем H6001C02IS отличается от H6001C15IS?', 'Обе 60 см, 4 конфорки, 8,06 кВт, трёхуровневые, вырез 552×470. У C02 в карточке отмечена WOK, у C15 — нет. C15 дешевле: 525 против 770 BYN. Белая C02 White сейчас 700 BYN (акция).'],
    ['Почему H6034C29IS дороже H6034C30IS?', 'По карточкам характеристики одинаковые: 58,4 см, 8,06 кВт, WOK 3,4 кВт, трёхуровневые, вырез 552×470. Разница в цене: 888 против 770 BYN. Если важна экономия — предлагайте C30IS. Rose Gold с ручками розового золота стоит те же 888 BYN.'],
    ['Что такое Flex Zone?', 'Две соседние зоны индукции объединяются в одну большую — под противень, утятницу или длинную рыбу. У I60H14, IF7003/7004/7007/7008 и I6S10B таких зон две (слева и справа).'],
    ['Hob2Hood будет работать с моей вытяжкой?', 'Только с совместимой вытяжкой — уточните её модель. I60H14 Black (Hob2Hood) стоит 777 BYN (дешевле обычной I60H14 — 850), но вырез у неё 560×480, а у обычной — 560×490.'],
    ['Как выбрать вытяжку?', 'Смотрите на производительность (м³/ч), ширину (обычно под 60-см плиту), уровень шума (до 45 дБ — комфортно) и тип: встраиваемая в шкаф, наклонная, купольная, Т-образная. Если нет трубы в вентиляцию — нужен режим рециркуляции и угольный фильтр.'],
    ['Чем отличается встраиваемая микроволновка от отдельностоящей?', 'Встраиваемая ставится в нишу или шкаф (обычно 595 мм шириной), отдельностоящая — на стол или полку. У встраиваемой важны габариты и вентиляция вокруг, у отдельностоящей — место на кухне.'],
    ['Сколько литров микроволновки хватит?', '20–21 л — одному или паре, разогреть тарелку и разморозить. 25 л — семье, удобно для больших тарелок и посуды. Мощность микроволн 700–900 Вт: чем выше, тем быстрее.'],
    ['Сколько комплектов посуды нужно в посудомойке?', '10 комплектов — на 2–3 человек, 14 — на 4–5 или с запасом на гостей. Ширина 45 см — для маленькой кухни, 60 см — стандарт. Тихая посудомойка — 42–44 дБ.'],
    ['Что такое класс энергопотребления A+++?', 'Это экономичность техники. A+++ — самый низкий расход электричества и воды, A — базовый уровень. У посудомоек также смотрят расход за цикл: 9–11 л воды и 0,65–0,95 кВт·ч.'],
    ['Какая мойка лучше — нержавейка или Granitek?', 'Нержавеющая сталь — прочная, доступная, привычная. Granitek / Metaltek — композит: держит цвет, меньше шумит, не темнеет, но дороже. Для врезной мойки важны размер чаши, глубина и вырез в столешнице.'],
    ['Что такое коландер, дозатор и крыло?', 'Коландер — съёмная вставка-дуршлаг в мойку. Дозатор — встраиваемый насос для жидкого мыла. Крыло — рифлёная площадка сбоку для сушки посуды.'],
    ['Какой смеситель выбрать?', 'Смотрите на высоту излива (высокий удобен для больших кастрюль), вылет, тип механизма (однорычажный удобнее), покрытие и наличие выдвижного душа. Если в мойке два отверстия — можно добавить кран для питьевой воды.'],
    ['Что такое рециркуляция и угольный фильтр?', 'Рециркуляция — вытяжка очищает воздух и возвращает его в кухню, без трубы в вентиляцию. Для этого нужен угольный фильтр: он задерживает запахи и меняется раз в 3–6 месяцев.'],
    ['Какая гарантия и доставка?', 'По данным карточек schtoff.by — официальная гарантия 24 месяца, доставка по Беларуси, рассрочка. Условия уточняйте на сайте в разделах «Гарантия и сервис», «Доставка и оплата», «Рассрочка».']
  ];
  const SCRIPTS = [
    ['Если бюджет до 600 BYN', '«До 600 рублей берём газ: <b>H3001C02IS</b> за 312 — домино с двумя конфорками, или <b>H6001C15IS</b> за 525 — полноценные 60 см, 4 конфорки и 8,06 кВт. Если нужна индукция — <b>I3H02B Black</b> за 451, домино с Flex Zone».', ['h3001c02is-black', 'h6001c15is-black', 'i3h02b-black']],
    ['Если маленькая кухня', '«Посмотрите домино 29–30 см: <b>H3001C15IS</b> за 447 — газ с тройной короной 3,4 кВт; или <b>I30H04</b> за 554 — индукция с Шеф-поваром и скошенным краем. Если нужно три конфорки — <b>H4501C15IS</b> на 45,5 см за 546».', ['h3001c15is-black', 'i30h04-black', 'h4501c15is-black']],
    ['Если дети', '«Тогда индукция: поверхность нагревается только под посудой, есть блокировка от детей и автоопределение посуды. Например, <b>I60H06</b> за 733 или <b>I60H01</b> с Flex Zone и поддержанием тепла за 815. Если всё же газ — во всех наших газовых есть газ-контроль».', ['i60h06-black', 'i60h01']],
    ['Если большая семья', '«Для 5 блюд сразу — газовая <b>H6048C30IS</b>: 70 см, 5 конфорок, 10,46 кВт, от 1258. Если нужна индукция с двумя Flex-зонами — <b>I60H14</b> за 850 или <b>I6S10B Nano Matte Black</b> за 1099 с поддержанием тепла и барбекю».', ['h6048c30is-black', 'i60h14-black', 'i6s10b-nano-matte-black']],
    ['Если нужна белая техника', '«Белая газовая панель 60 см — <b>H6001C02IS White</b> за 700 (акция), 8,06 кВт и WOK. Белая индукция 60 см — <b>I60H01 White</b> за 848 с Flex Zone и поддержанием тепла. На 45 см — <b>IT4603 White</b> за 723 или газ <b>H4501C15IS White</b> за 619».', ['h6001c02is-white', 'i60h01-white', 'it4603-white']],
    ['Если хочется дизайн, а не «как у всех»', '«Есть <b>H6020P20IS Ivory</b> — бежевая эмаль в ретро-стиле, 1121 BYN. Или <b>H6048C30IS Rose Gold</b> — 70 см, 5 конфорок, ручки розовое золото, 1388. Из нержавейки — <b>H6020P26IS Inox</b> за 560. Матовые: <b>H6002C16IS Nano Matte Black</b> 998 и <b>H6001C28IS Grey</b> 938».', ['h6020p20is-ivory', 'h6048c30is-rose-gold', 'h6020p26is-inox']],
    ['Если важна выгода в 60 см', '«Из газа лучшая цена — <b>H6001C15IS</b> за 525 (4 конфорки, 8,06 кВт), а <b>H6047C30IS</b> за 699 — это уже 64 см и 8,58 кВт с тройной короной при том же вырезе 552×470. Из индукции — <b>I60H06</b> за 733 или <b>I60H12</b> за 774».', ['h6001c15is-black', 'h6047c30is-black', 'i60h06-black']],
    ['Если есть вытяжка с Hob2Hood', '«Обратите внимание на <b>I60H14 Black (Hob2Hood)</b> за 777 — панель сама управляет совместимой вытяжкой: включили зону — вытяжка прибавила обороты. Она дешевле обычной I60H14 на 73 BYN. Только вырез у неё 560×480 — сверьте со столешницей».', ['schtoff-i60h14-black-hob2hood']],
    ['Если просят «самую умную» индукцию', '«<b>I6S10B Grey</b> за 1248: четыре зоны по 1900 Вт с бустером 2200, две Flex-зоны, автоматика закипания, поддержание тепла до 2 часов, барбекю до 8 часов. В чёрном матовом Nano — 1099. Или <b>I60H15</b> за 1042 — Шеф-повар и Flex-зона».', ['schtoff-i6s10b-grey', 'i6s10b-nano-matte-black', 'i60h15-black']],
    ['Если нужна вытяжка к плите', '«Для обычной кухни хватит производительности 600–800 м³/ч и шума до 45 дБ. Если плита газовая или вы часто готовите — лучше 1000–1300 м³/ч. Сначала скажите, есть ли вывод в вентиляцию: от этого зависит, нужен ли угольный фильтр для рециркуляции».', []],
    ['Если нужна посудомойка', '«На 2–3 человек хватит 10 комплектов и ширины 45 см, на большую семью — 14 комплектов и 60 см. Обратите внимание на уровень шума: 44 дБ — тихо, 47 дБ — слышно. Автооткрывание дверцы помогает быстрее высушить посуду».', []],
    ['Если нужна микроволновка в нишу', '«Встраиваемая микроволновка обычно 595 мм шириной и 390 мм высотой — уточните нишу. 20–21 л хватит одному-двоим, 25 л — семье. Если хотите не только разогревать, но и запекать — берите с грилем».', []]
  ];
  function initFaq() {
    const fl = $('#faqList');
    if (fl) fl.innerHTML = FAQ.map(([q, a]) => `<details class="qa"><summary>${svg('chev')}${esc(q)}</summary><div class="qa-body">${esc(a)}</div></details>`).join('');
    const sl = $('#scriptList');
    if (sl) sl.innerHTML = SCRIPTS.map(([who, phrase, slugs]) => {
      const links = (slugs || []).map(s => { const r = bySlug(s); return r ? `<button class="linklike" type="button" onclick="openModel('${esc(s)}')">${esc(r.brand === 'Schtoff' ? '' : brandLabel(r.brand) + ' ')}${esc(r.model)}</button>` : ''; }).join('');
      return `<div class="script-row"><div class="who">${esc(who)}</div><div class="phrase">${phrase}</div>${links ? `<div class="offer"><span>Показать:</span>${links}</div>` : ''}</div>`;
    }).join('');
  }

  // ---------------- All products table ----------------
  const tbl = { cat: 'all', brand: 'all', q: '', sortKey: 'category', sortDir: 'asc' };
  function initTable() {
    const catSel = $('#tableCat'), brandSel = $('#tableBrand');
    if (!catSel) return;
    catSel.innerHTML = '<option value="all">Все категории</option>' + CAT_KEYS.map(k => `<option value="${k}">${esc(CATS[k].plural)} (${byCat(k).length})</option>`).join('');
    brandSel.innerHTML = brandOptionsFor('all');
    const ths = $$('#allTable thead th[data-key]');
    const render = () => {
      const q = tbl.q.trim().toLowerCase();
      let list = RECORDS.filter(r => (tbl.cat === 'all' || r.category === tbl.cat) && (tbl.brand === 'all' || (r.brand || '') === tbl.brand) && (!q || matchesHay(r, q)));
      const dir = tbl.sortDir === 'asc' ? 1 : -1;
      const key = tbl.sortKey;
      list.sort((a, b) => {
        if (key === 'price') {
          const pa = a.price == null ? Infinity : a.price, pb = b.price == null ? Infinity : b.price;
          return (pa - pb) * dir || a.model.localeCompare(b.model, 'ru');
        }
        const va = key === 'category' ? catOf(a).name : key === 'brand' ? brandLabel(a.brand) : key === 'model' ? (brandLabel(a.brand) + ' ' + a.model) : a.highlight || '';
        const vb = key === 'category' ? catOf(b).name : key === 'brand' ? brandLabel(b.brand) : key === 'model' ? (brandLabel(b.brand) + ' ' + b.model) : b.highlight || '';
        return String(va).localeCompare(String(vb), 'ru') * dir || a.id - b.id;
      });
      $('#tableCount').textContent = `${list.length} из ${RECORDS.length}`;
      const tb = $('#allTable tbody');
      tb.innerHTML = list.map(r => {
        const old = (r.old_price && r.price) ? `<span class="old">${fmt(r.old_price)}</span>` : '';
        return `<tr>
          <td><span class="tag outline">${esc(catOf(r).name)}</span></td>
          <td><span class="type-cell"><i class="dot" style="background:${BRAND_DOT[r.brand] || '#667085'}"></i>${esc(brandLabel(r.brand))}</span></td>
          <td class="mod"><button type="button" onclick="openModel('${esc(r.slug)}')">${esc(r.model)}</button></td>
          <td class="price-cell">${r.price == null ? '<span style="color:var(--muted);font-weight:500">по запросу</span>' : fmt(r.price) + ' BYN'} ${old}</td>
          <td class="hl-cell">${esc(r.highlight || '')}</td>
          <td><div class="row-actions"><button class="mini-btn" type="button" onclick="compareModel('${esc(r.slug)}')">Сравнить</button><button class="mini-btn primary" type="button" onclick="openModel('${esc(r.slug)}')">Подробнее</button></div></td>
        </tr>`;
      }).join('');
      ths.forEach(th => {
        th.classList.toggle('sort-asc', th.dataset.key === tbl.sortKey && tbl.sortDir === 'asc');
        th.classList.toggle('sort-desc', th.dataset.key === tbl.sortKey && tbl.sortDir === 'desc');
      });
    };
    catSel.addEventListener('change', () => { tbl.cat = catSel.value; tbl.brand = 'all'; brandSel.innerHTML = brandOptionsFor(tbl.cat); brandSel.value = 'all'; render(); });
    brandSel.addEventListener('change', () => { tbl.brand = brandSel.value; render(); });
    $('#tableSearch').addEventListener('input', e => { tbl.q = e.target.value; render(); });
    ths.forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.key; if (!k) return;
      if (tbl.sortKey === k) tbl.sortDir = tbl.sortDir === 'asc' ? 'desc' : 'asc'; else { tbl.sortKey = k; tbl.sortDir = 'asc'; }
      render();
    }));
    render();
  }

  // ---------------- Global search ----------------
  function initGlobalSearch() {
    const inp = $('#globalSearch'), pop = $('#searchPop');
    if (!inp || !pop) return;
    let items = [];
    const close = () => { pop.classList.remove('is-open'); pop.innerHTML = ''; items = []; };
    function render() {
      const q = inp.value.trim().toLowerCase();
      if (!q) { pop.innerHTML = '<div class="sp-empty">Введите модель, категорию или слово: Flex, гриль, 60 см, H6034…</div>'; pop.classList.add('is-open'); items = []; return; }
      items = RECORDS.filter(r => matchesHay(r, q)).slice(0, 12);
      pop.innerHTML = items.length ? items.map(r => `<button class="sp-item" type="button" data-slug="${esc(r.slug)}"><span class="sp-dot" style="background:${BRAND_DOT[r.brand] || '#667085'}"></span><span class="sp-name">${esc(brandLabel(r.brand))} ${esc(r.model)}</span><span class="sp-fam">${esc(catOf(r).name)}</span><span class="sp-price">${r.price == null ? 'по запросу' : fmt(r.price) + ' BYN'}</span></button>`).join('') : '<div class="sp-empty">Ничего не найдено. Попробуйте «Flex», «WOK», «гриль» или «60 см».</div>';
      pop.classList.add('is-open');
    }
    inp.addEventListener('focus', render);
    inp.addEventListener('input', render);
    pop.addEventListener('click', e => { const b = e.target.closest('.sp-item'); if (!b) return; openModel(b.dataset.slug); inp.value = ''; close(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && items.length) { openModel(items[0].slug); inp.value = ''; close(); inp.blur(); }
      if (e.key === 'Escape') { close(); inp.blur(); }
    });
    document.addEventListener('click', e => { if (!e.target.closest('.global-search')) close(); });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); inp.focus(); inp.select(); }
    });
  }

  // ---------------- Boot ----------------
  async function init() {
    await loadPrices();
    initOverview();
    initCatalog();
    initCompare();
    initPicker();
    initGlossary();
    initFaq();
    initTable();
    initGlobalSearch();
    TABS = $$('.tab'); PANELS = $$('.tab-panel');
    TABS.forEach(t => t.addEventListener('click', () => activateTab(t.dataset.tab)));
    const navToggle = $('#navToggle');
    const m = $('#productModal');
    if (m) m.addEventListener('click', e => { if (e.target === m) closeModal(); });
    const mc = $('#productModalClose'); if (mc) mc.addEventListener('click', closeModal);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if ($('#productModal').classList.contains('is-open')) closeModal(); if (document.body.classList.contains('nav-open')) toggleSidebar(false); }
    });
    window.addEventListener('hashchange', () => { const h = (location.hash || '').replace('#', ''); if (h && TABS.some(t => t.dataset.tab === h)) activateTab(h, { updateHash: false }); });
    const initial = (location.hash || '').replace('#', '');
    activateTab(initial && TABS.some(t => t.dataset.tab === initial) ? initial : (TABS.some(t => t.dataset.tab === 'overview') ? 'overview' : TABS[0].dataset.tab), { updateHash: false, scroll: false });
    const ws = $('#wsMeta'); if (ws) ws.textContent = `${RECORDS.length} ${plural(RECORDS.length, ['товар', 'товара', 'товаров'])} · ${CAT_KEYS.length} категорий`;
    const allCnt = $('#navAllCount'); if (allCnt) allCnt.textContent = RECORDS.length;
  }
  init();
})();
