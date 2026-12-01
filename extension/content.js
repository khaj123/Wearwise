/* wearwise shopping assistant — content script.
   On the wearwise app: syncs preferences, wardrobe and wishlist into the extension.
   On shop product pages: reads the product (schema.org JSON-LD or product meta tags),
   then shows a pop-up when a kinder alternative passes every enabled preference,
   or when the shopper already owns something similar. */
(() => {
  const D = WEARWISE_DATA;
  const defaults = {
    prefs: {price: true, style: false, material: false, second: true, styles: [], materials: []},
    notifications: {browser: true, morning: true},
    wardrobe: D.initialWardrobe, saved: [], pendingSaves: [], alerts: [],
    appUrl: 'http://localhost:8000/', linked: false, paused: false
  };
  /* After the extension is reloaded, tabs that were already open keep this old copy running.
     Chrome then throws "Extension context invalidated", so stop quietly instead. */
  const timers = [];
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };
  const stop = () => timers.forEach(clearInterval);
  const safe = fn => new Promise(r => { if (!alive()) { stop(); return r(null); } try { fn(r); } catch { stop(); r(null); } });
  const get = () => safe(r => chrome.storage.local.get(defaults, r));
  const set = o => safe(r => chrome.storage.local.set(o, () => r(true)));

  /* ---------- 1. Running inside the wearwise app: keep the extension in sync ---------- */
  if (document.querySelector('meta[name="wearwise-app"]')) {
    let last = null;
    const sync = async () => {
      let raw;
      try { raw = localStorage.getItem(D.KEY); } catch { return; }
      const st = await get();
      if (!st) return;
      const appUrl = location.href.split('#')[0];
      let d = null;
      try { d = JSON.parse(raw || 'null'); } catch {}
      if (d && (st.pendingSaves.length || st.alerts.length)) {
        d.saved = [...new Set([...(d.saved || []), ...st.pendingSaves])];
        /* Hand the pop-ups shown while shopping to the app's notification list. */
        const known = new Map((d.alerts || []).map(a => [a.id, a]));
        st.alerts.forEach(a => known.set(a.id, {...known.get(a.id), ...a}));
        d.alerts = [...known.values()].sort((a, b) => b.at - a.at).slice(0, 40);
        raw = JSON.stringify(d);
        try { localStorage.setItem(D.KEY, raw); } catch {}
        await set({pendingSaves: [], alerts: []});
        window.dispatchEvent(new Event('wearwise:external-update'));
      }
      if (raw === last) return;
      last = raw;
      if (!d || !d.setupComplete) { await set({appUrl}); return; }
      await set({
        appUrl, linked: true, prefs: d.prefs, notifications: d.notifications, saved: d.saved || [],
        wardrobe: (d.wardrobe || []).map(w => ({id: w.id, name: w.name, category: w.category, img: w.img, kind: w.kind || D.kindOf(w.name, w.category)}))
      });
    };
    sync();
    timers.push(setInterval(sync, 1500));
    chrome.storage.onChanged.addListener(c => { if (c.pendingSaves || c.alerts) sync(); });
    return;
  }

  /* ---------- 2. Reading the product on a shop page ---------- */
  const num = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 ? n : null; };
  const fromJsonLd = () => {
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
      let j; try { j = JSON.parse(s.textContent); } catch { continue; }
      const stack = [j];
      while (stack.length) {
        const o = stack.pop();
        if (!o || typeof o !== 'object') continue;
        if (Array.isArray(o)) { stack.push(...o); continue; }
        if (o['@graph']) stack.push(o['@graph']);
        if (![].concat(o['@type'] || []).includes('Product')) continue;
        const offer = [].concat(o.offers || [])[0] || {};
        const price = num(offer.price ?? offer.lowPrice);
        if (!price) continue;
        const ship = [].concat(offer.shippingDetails || [])[0];
        return {name: o.name, price, currency: offer.priceCurrency, delivery: num(ship?.shippingRate?.value) || 0,
                material: o.material, category: o.category, brand: o.brand?.name || o.brand};
      }
    }
    return null;
  };
  const fromMeta = () => {
    const m = n => document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content;
    const price = num(m('product:price:amount') || m('og:price:amount'));
    return price ? {name: m('og:title') || document.title, price, delivery: 0, currency: m('product:price:currency') || m('og:price:currency')} : null;
  };
  const detect = () => {
    const p = fromJsonLd() || fromMeta();
    if (!p || !p.name || (p.currency && p.currency !== 'GBP')) return null;
    p.kind = D.kindOf(`${p.name} ${p.category || ''}`, '');
    return p.kind ? p : null;
  };

  /* ---------- 3. Deciding what to show ---------- */
  const evaluate = (st, product) => {
    if (st.paused || st.notifications.browser === false) return {alt: null, owned: null};
    const original = product.price + (product.delivery || 0);
    const ok = D.alternatives(st.prefs, st.notifications, product.kind, original).filter(x => x.m.ok);
    const owned = st.wardrobe.find(w => (w.kind || D.kindOf(w.name, w.category)) === product.kind) || null;
    return {alt: ok[0] || null, more: Math.max(0, ok.length - 1), owned, original};
  };

  /* ---------- 4. The pop-up (shadow DOM keeps the shop's CSS out) ---------- */
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pic = n => (String(n).startsWith('data:') ? n : chrome.runtime.getURL(`assets/${n}.jpg`));
  const CSS = `
    :host{all:initial}
    .card{position:fixed;top:16px;right:16px;width:340px;max-width:calc(100vw - 32px);z-index:2147483647;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#5C4033;background:#F2F2E7;border-radius:18px;box-shadow:0 14px 40px rgba(45,32,29,.28);overflow:hidden;animation:in .25s ease-out}
    @keyframes in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion:reduce){.card{animation:none}}
    .card.anchored{position:absolute;right:12px;width:min(340px,calc(100% - 24px))}
    .mini{all:unset;box-sizing:border-box;display:none;width:100%;cursor:pointer;align-items:center;gap:10px;padding:10px 12px}
    .mini img{width:40px;height:44px}.mini b{display:block;font-size:13.5px}.mini small{display:block;font-size:12px}
    .mini .chev{margin-left:auto;font-size:18px;color:#905560}
    .card.collapsed section,.card.collapsed .foot{display:none}.card.collapsed .mini{display:flex}
    .card.compact header{padding:7px 10px 7px 14px}.card.compact .logo{font-size:16px}
    .card.compact section{padding:10px 12px}.card.compact .tag{margin-bottom:6px}
    .card.compact img{width:46px;height:52px}.card.compact h3{font-size:15px}
    .card.compact .price{margin:8px 0;padding:7px 10px}.card.compact .price b{font-size:18px}
    .card.compact .why,.card.compact .foot,.card.compact .meta:not(.caps){display:none}
    .card.compact button.btn{padding:8px 14px;font-size:12.5px}
    @media (max-width:520px){.card:not(.anchored){top:auto;bottom:12px;left:12px;right:12px;width:auto;max-height:70vh;overflow:auto}}
    header{display:flex;align-items:center;gap:10px;background:#905560;color:#F5F5DC;padding:10px 12px 10px 16px}
    .logo{font:700 18px Georgia,serif;letter-spacing:-.4px}
    .label{flex:1;font-size:10px;letter-spacing:.2em;text-transform:uppercase;opacity:.9}
    .x{all:unset;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;font-size:18px;color:#F5F5DC}
    .x:hover{background:rgba(245,245,220,.18)}
    section{padding:14px 16px}
    section+section{border-top:1px solid #D6E0C1}
    .tag{display:inline-block;background:#CC5500;color:#F5F5DC;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:4px 9px;border-radius:20px;margin-bottom:10px}
    .tag.green{background:#526D1B;color:#F5F5DC}
    .row{display:flex;gap:12px;align-items:center}
    img{width:64px;height:72px;object-fit:cover;border-radius:10px;background:#F5F5DC;flex:none}
    h3{margin:0;font:700 17px/1.2 Georgia,serif;color:#5C4033}
    .meta{font-size:12px;margin:2px 0 0}
    .meta.caps{text-transform:uppercase;letter-spacing:.08em;font-size:11px}
    .price{display:flex;align-items:baseline;justify-content:space-between;gap:8px;background:#F5F5DC;border-radius:12px;padding:10px 12px;margin:12px 0 8px}
    .price b{font:700 22px Georgia,serif}.price s{font-size:13px}
    .why{list-style:none;margin:0 0 12px;padding:0;font-size:12.5px}
    .why li:before{content:"✓ ";color:#526D1B;font-weight:800}
    .actions{display:flex;gap:8px}
    button.btn{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;border-radius:100px;padding:10px 16px;font-weight:700;font-size:13px}
    .btn.primary{flex:1;background:#905560;color:#F5F5DC}
    .btn.ghost{background:#F5F5DC;color:#5C4033;border:1px solid #D6E0C1}
    .btn.ghost.done{background:#526D1B;color:#F5F5DC;border-color:#526D1B}
    .btn.green-btn{flex:1;background:#526D1B;color:#F5F5DC}
    button.btn:focus-visible,.x:focus-visible{outline:3px solid #CC5500;outline-offset:2px}
    .more{font-size:12px;margin:-4px 0 10px;color:#905560;font-weight:700}
    .card.compact .more{display:none}
    .foot{font-size:11px;padding:8px 16px 12px;opacity:.85}`;
  let host = null, lastShow = null, wasCompact = null;
  const remove = () => { host?.remove(); host = null; };
  const show = (st, product, res) => {
    remove();
    lastShow = [st, product, res];
    const {alt, owned, original} = res;
    if (!alt && !owned) return;
    host = document.createElement('wearwise-assistant');
    const root = host.attachShadow({mode: 'closed'});
    const saved = alt && (st.saved.includes(alt.item.id) || st.pendingSaves.includes(alt.item.id));
    const a = alt?.item;
    const anchor = document.querySelector('[data-wearwise-anchor]');
    wasCompact = (anchor ? anchor.clientWidth : innerWidth) < 520;
    /* Sit below the shop's header so its menu stays usable; on phone widths start as a small notification bar. */
    const hdr = anchor && anchor.querySelector('header');
    const top = hdr ? hdr.offsetTop + hdr.offsetHeight + 10 : 12;
    const summary = a ? `Cheaper option · ${D.money(D.total(a))} delivered` : 'You already own something similar';
    const sub = a ? `${a.name}${owned ? ' · you own one too' : ''}` : owned.name;
    root.innerHTML = `<style>${CSS}</style><aside style="${anchor ? `top:${top}px` : ''}" class="card ${anchor ? 'anchored' : ''} ${wasCompact ? 'compact collapsed' : ''}" role="dialog" aria-label="wearwise shopping assistant">
      <header><span class="logo">wearwise</span><span class="label">Assistant</span><button class="x" data-a="close" aria-label="Dismiss">×</button></header>
      <button class="mini" data-a="expand" aria-label="Show wearwise suggestion"><img src="${esc(pic(a ? a.id : owned.img))}" alt=""><span><b>${esc(summary)}</b><small>${esc(sub)}</small></span><span class="chev">⌄</span></button>
      ${a ? `<section>
        <span class="tag">${D.total(a) < original ? 'Cheaper + kinder' : 'Kinder choice'}</span>
        <div class="row"><img src="${esc(pic(a.id))}" alt=""><div><h3>${esc(a.name)}</h3><p class="meta caps">${esc(a.brand)} · ${esc(a.source)}</p><p class="meta">${esc(a.condition)} · ${esc(a.material.toLowerCase())}</p></div></div>
        <div class="price"><span><b>${D.money(D.total(a))}</b> delivered</span><s>${D.money(original)}</s></div>
        <ul class="why">${alt.m.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        ${res.more ? `<p class="more">+ ${res.more} more cheaper option${res.more > 1 ? 's' : ''} in your wearwise notifications</p>` : ''}
        <div class="actions"><button class="btn primary" data-a="view">View in app</button><button class="btn ghost ${saved ? 'done' : ''}" data-a="save">${saved ? 'Saved ✓' : 'Save'}</button></div>
      </section>` : ''}
      ${owned ? `<section>
        <span class="tag green">Already in your wardrobe</span>
        <div class="row"><img src="${esc(pic(owned.img))}" alt=""><div><h3>${esc(owned.name)}</h3><p class="meta">You own something similar. Rewear it, no need to buy.</p></div></div>
        <div class="actions" style="margin-top:12px"><button class="btn green-btn" data-a="style">Style it · outfit inspiration</button></div>
      </section>` : ''}
      <p class="foot">Based on your wearwise preferences. Sample data for a research prototype.</p>
    </aside>`;
    root.addEventListener('click', async e => {
      const act = e.target.closest('[data-a]')?.dataset.a;
      if (act === 'close') { dismissedFor = location.href; remove(); }
      if (act === 'expand') root.querySelector('.card').classList.remove('collapsed');
      if (act === 'view') window.open(`${st.appUrl}#product=${a.id}`, '_blank', 'noopener');
      if (act === 'style') window.open(`${st.appUrl}#inspo=${encodeURIComponent(owned.id)}`, '_blank', 'noopener');
      if (act === 'save' && !e.target.classList.contains('done')) {
        const cur = await get();
        if (!cur) return;
        await set({pendingSaves: [...new Set([...cur.pendingSaves, a.id])]});
        e.target.classList.add('done'); e.target.textContent = 'Saved ✓';
      }
    });
    (anchor || document.documentElement).appendChild(host);
  };

  /* Each pop-up is also saved as a notification the app lists under the bell icon. */
  const recorded = new Set();
  const record = async (product, res) => {
    if (!res.alt && !res.owned) return;
    const id = `${location.host}${location.pathname}${location.search}|${res.alt?.item.id || ''}|${res.owned?.id || ''}`;
    if (recorded.has(id)) return;
    recorded.add(id);
    const cur = await get();
    if (!cur) return;
    const alert = {id, at: Date.now(), shop: location.hostname === 'localhost' ? 'NORTHLANE demo shop' : location.hostname,
      product: product.name, price: res.original, altId: res.alt?.item.id || null, more: res.more || 0, ownedId: res.owned?.id || null, url: location.href};
    await set({alerts: [alert, ...cur.alerts.filter(a => a.id !== id)].slice(0, 40)});
  };

  /* ---------- 5. Run on load, on URL changes (single-page shops) and when preferences change ---------- */
  let dismissedFor = null, lastUrl = location.href, current = null;
  const run = async (force = false) => {
    const product = detect();
    const st = await get();
    if (!st) return;
    const res = product ? evaluate(st, product) : {alt: null, owned: null};
    current = {product, res};
    if (!product || (!force && dismissedFor === location.href)) { if (!product) remove(); return; }
    show(st, product, res);
    record(product, res);
  };
  run();
  /* Redraw when the page switches between phone and desktop widths. */
  new ResizeObserver(() => { if (!host || !lastShow) return; const a = document.querySelector('[data-wearwise-anchor]'); if (((a ? a.clientWidth : innerWidth) < 520) !== wasCompact) show(...lastShow); }).observe(document.querySelector('[data-wearwise-anchor]') || document.documentElement);
  timers.push(setInterval(() => { if (location.href !== lastUrl) { lastUrl = location.href; run(); } }, 1000));
  chrome.storage.onChanged.addListener(c => { if (c.prefs || c.notifications || c.wardrobe || c.paused) run(); });
  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg.type === 'status') reply({product: current?.product || null, alt: current?.res.alt?.item.name || null, owned: current?.res.owned?.name || null});
    if (msg.type === 'show') { dismissedFor = null; run(true); reply({ok: true}); }
  });
})();
