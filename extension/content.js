/* wearwise shopping assistant — content script.
   Runs two ways: inside the browser extension, or (web mode) loaded directly by the demo shop page,
   so visitors without the extension still see the notifications. If both run, the extension wins.
   On the wearwise app: syncs preferences, wardrobe and wishlist into the extension.
   On shop product pages: reads the product (schema.org JSON-LD or product meta tags),
   then shows a pop-up when a kinder alternative passes every enabled preference,
   or when the shopper already owns something similar. */
(() => {
  const D = WEARWISE_DATA;
  const EXT = (() => { try { return !!chrome.runtime?.id; } catch { return false; } })();
  const mark = 'data-wearwise-extension';
  if (EXT) { document.documentElement.setAttribute(mark, ''); document.querySelectorAll('wearwise-assistant[data-web]').forEach(e => e.remove()); }
  else if (document.documentElement.hasAttribute(mark)) return;
  /* Web mode: the app lives one folder above extension/ (same site, so its saved preferences can be read directly). */
  const ROOT = !EXT && document.currentScript ? new URL('../', document.currentScript.src).href : null;
  const PENDING = 'wearwise-pending-alerts';
  const defaults = {
    prefs: {price: true, style: false, material: false, second: true, styles: [], materials: []},
    notifications: {browser: true, morning: true},
    wardrobe: D.initialWardrobe, saved: [], pendingSaves: [], alerts: [],
    appUrl: 'https://khaj123.github.io/Wearwise/', linked: false, paused: false
  };
  /* After the extension is reloaded, tabs that were already open keep this old copy running.
     Chrome then throws "Extension context invalidated", so stop quietly instead. */
  const timers = [];
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };
  const stop = () => timers.forEach(clearInterval);
  const safe = fn => new Promise(r => { if (!alive()) { stop(); return r(null); } try { fn(r); } catch { stop(); r(null); } });
  const webState = () => {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(D.KEY) || 'null'); } catch {}
    const ok = !!(d && d.setupComplete && d.prefs);
    return {...defaults, appUrl: ROOT, linked: ok, prefs: ok ? d.prefs : defaults.prefs, notifications: d?.notifications || defaults.notifications,
      wardrobe: (Array.isArray(d?.wardrobe) ? d.wardrobe : D.initialWardrobe).map(w => ({...w, kind: w.kind || D.kindOf(w.name, w.category)}))};
  };
  const get = () => EXT ? safe(r => chrome.storage.local.get(defaults, r)) : Promise.resolve(webState());
  const set = o => safe(r => chrome.storage.local.set(o, () => r(true)));

  /* ---------- 1. Running inside the wearwise app: keep the extension in sync ---------- */
  if (EXT && document.querySelector('meta[name="wearwise-app"]')) {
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
  const pic = n => (String(n).startsWith('data:') ? n : EXT ? chrome.runtime.getURL(`assets/${n}.jpg`) : `${ROOT}assets/${n}.jpg`);
  const CSS = `
    :host{all:initial}
    .stack{position:fixed;top:12px;right:12px;width:300px;max-width:calc(100vw - 24px);z-index:2147483647;display:flex;flex-direction:column;gap:10px;overflow-x:hidden;box-sizing:content-box;padding:10px 30px 38px;margin:-10px -30px 0 0;pointer-events:none;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#5C4033}
    .stack.anchored{position:absolute;max-width:calc(100% - 24px)}
    .card{pointer-events:auto;background:#F2F2E7;border:1px solid #905560;border-radius:14px;padding:14px 16px 16px;box-shadow:0 8px 24px rgba(45,32,29,.22);
      animation:in .62s cubic-bezier(.22,1,.36,1) var(--d,0s) backwards;transition:transform .2s ease,box-shadow .2s ease}
    .card:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(45,32,29,.28)}
    /* Arrival: slides in from the right with a soft settle, then the details follow one after another */
    @keyframes in{0%{opacity:0;transform:translateX(48px) scale(.94)}60%{opacity:1;transform:translateX(-4px) scale(1.01)}100%{opacity:1;transform:none}}
    @keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
    @keyframes zoom{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}
    @keyframes pop{0%{opacity:0;transform:scale(.6)}65%{opacity:1;transform:scale(1.1)}100%{transform:scale(1)}}
    @keyframes shine{from{transform:translateX(-130%)}to{transform:translateX(130%)}}
    @keyframes ring{0%{box-shadow:0 0 0 0 rgba(204,85,0,.55)}100%{box-shadow:0 0 0 9px rgba(204,85,0,0)}}
    .card img{animation:zoom .5s cubic-bezier(.22,1,.36,1) calc(var(--d,0s) + .18s) backwards}
    .card .eyebrow,.card .name,.card .sub,.card .big{animation:rise .4s ease-out calc(var(--d,0s) + .22s) backwards}
    .card .pricebox{animation:rise .4s ease-out calc(var(--d,0s) + .3s) backwards}
    .card .now{position:relative;overflow:hidden;animation:pop .5s cubic-bezier(.34,1.56,.64,1) calc(var(--d,0s) + .42s) backwards}
    .card .now:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.5) 50%,transparent 70%);transform:translateX(-130%);animation:shine .9s ease-out calc(var(--d,0s) + .95s) 1}
    .card .save{animation:pop .45s cubic-bezier(.34,1.56,.64,1) calc(var(--d,0s) + .55s) backwards,ring 1s ease-out calc(var(--d,0s) + 1.1s) 2}
    .card .why li{animation:rise .35s ease-out backwards}
    .card .why li:nth-child(1){animation-delay:calc(var(--d,0s) + .5s)}.card .why li:nth-child(2){animation-delay:calc(var(--d,0s) + .58s)}
    .card .why li:nth-child(3){animation-delay:calc(var(--d,0s) + .66s)}.card .why li:nth-child(n+4){animation-delay:calc(var(--d,0s) + .74s)}
    .card button.btn{animation:rise .4s ease-out calc(var(--d,0s) + .7s) backwards}
    @media (prefers-reduced-motion:reduce){.card,.card *,.card .now:after{animation:none!important;transition:none!important}}
    .top{display:flex;align-items:center;justify-content:space-between}
    .logo{font:700 22px/1 Georgia,"Times New Roman",serif;letter-spacing:-.5px;color:#5C4033}
    .x{all:unset;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;font-size:22px;line-height:1;color:#5C4033}
    .x:hover{background:#D6E0C1}
    .eyebrow{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;margin:6px 0 10px;opacity:.85}
    .row{display:flex;gap:12px;align-items:center}
    img{width:64px;height:68px;object-fit:cover;border-radius:10px;background:#F5F5DC;flex:none}
    .name{font-weight:700;font-size:14.5px;margin:0}
    .sub{font-size:13px;margin:2px 0 0;opacity:.85}
    .big{font-weight:800;font-size:18px;margin:4px 0 0}
    .pricebox{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#F5F5DC;border:1px solid #D6E0C1;border-radius:12px;padding:8px 12px;margin-top:12px}
    .now{font:800 24px/1 system-ui,-apple-system,"Segoe UI",sans-serif;color:#F5F5DC;background:#CC5500;border-radius:10px;padding:6px 10px}.now small{color:#F5F5DC}.now small{font-size:12px;font-weight:600;margin-left:4px}
    .was{font-size:12px;text-align:right;line-height:1.6;flex:none}.was s{opacity:.8}
    .save{display:inline-block;white-space:nowrap;background:#CC5500;color:#F5F5DC;font-weight:800;font-size:12px;border-radius:20px;padding:2px 8px}
    /* Phone width: the same card design, scaled down, top-right below the page's top bar */
    .stack.phone{right:8px;left:auto;width:min(258px,calc(100% - 16px));max-width:none;gap:8px;max-height:calc(100% - 16px);overflow-y:auto;scrollbar-width:none}
    .phone .card{padding:9px 11px 11px;border-radius:14px}
    .phone .logo{font-size:16px}.phone .x{width:22px;height:22px;font-size:17px}
    .phone .eyebrow{font-size:9.5px;margin:2px 0 7px}
    .phone img{width:46px;height:50px;border-radius:8px}
    .phone .row{gap:9px}.phone .name{font-size:12.5px}.phone .sub{font-size:11px}.phone .big{font-size:14px;margin-top:1px}
    .phone .pricebox{margin-top:8px;padding:5px 8px;border-radius:10px}
    .phone .now{font-size:16px;padding:4px 7px;border-radius:8px}.phone .now small{font-size:10px}
    .phone .was{font-size:10.5px}.phone .save{font-size:10.5px;padding:1px 6px}
    .phone .why{margin:7px 0 8px;font-size:11.5px;line-height:1.4}
    .phone button.btn{padding:7px 12px;font-size:12px}
    /* Compact desktop cards: two stacked cards (with their buttons) fit on a laptop screen; scroll if the window is very short */
    .stack:not(.phone){max-height:calc(100vh - 24px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
    .stack.anchored:not(.phone){max-height:calc(100vh - 24px)}
    .stack:not(.phone) .card{padding:11px 14px 13px}
    .stack:not(.phone) .logo{font-size:19px}
    .stack:not(.phone) .x{width:26px;height:26px;font-size:20px}
    .stack:not(.phone) .eyebrow{margin:3px 0 8px;font-size:10.5px}
    .stack:not(.phone) img{width:52px;height:56px}
    .stack:not(.phone) .name{font-size:14px}.stack:not(.phone) .sub{font-size:12.5px}.stack:not(.phone) .big{font-size:16px;margin-top:2px}
    .stack:not(.phone) .pricebox{margin-top:9px;padding:6px 10px}
    .stack:not(.phone) .now{font-size:20px;padding:5px 9px}
    .stack:not(.phone) .why{margin:8px 0 10px;font-size:12.5px;line-height:1.45}
    .stack:not(.phone) button.btn{padding:9px 14px;font-size:13.5px}
    .phone .p{font-size:11.5px;line-height:1.3;margin:0 2px}.phone .p b{color:#CC5500}
    .why{list-style:none;margin:12px 0 14px;padding:0;color:#526D1B;font-size:13px;line-height:1.5}
    .why li:before{content:"✓ "}
    button.btn{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;text-align:center;border-radius:100px;padding:11px 16px;font-weight:700;font-size:14px;background:#905560;color:#F5F5DC}
    button.btn:hover{filter:brightness(1.06)}
    button.btn:focus-visible,.x:focus-visible{outline:3px solid #CC5500;outline-offset:2px}`;
  let host = null, lastShow = null, wasPhone = null, shownSig = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Dismiss: the card slides out to the right, then any card below glides up into its place. */
  const leave = (c, done) => {
    if (still() || !c.animate) { c.remove(); return done(); }
    const others = [...c.parentNode.querySelectorAll('.card')].filter(o => o !== c);
    const before = others.map(o => o.getBoundingClientRect().top);
    c.style.pointerEvents = 'none';
    c.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateX(60px) rotate(1.5deg)'}], {duration: 260, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'})
      .onfinish = () => {
        c.remove();
        others.forEach((o, i) => { const dy = before[i] - o.getBoundingClientRect().top; if (dy) o.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {duration: 380, easing: 'cubic-bezier(.22,1,.36,1)'}); });
        done();
      };
  };
  const remove = () => { host?.remove(); host = null; shownSig = null; };
  /* price = {now, was, save} for a cheaper option, or null for an owned piece */
  const card = (eyebrow, img, name, sub, big, price, reasons, label, act, delay = 0) => `<article class="card" style="--d:${delay}s" role="dialog" aria-label="wearwise: ${esc(eyebrow)}">
      <div class="top"><span class="logo">wearwise</span><button class="x" data-a="close" aria-label="Dismiss">×</button></div>
      <div class="eyebrow">${esc(eyebrow)}</div>
      <div class="row"><img src="${esc(img)}" alt=""><div><p class="name">${esc(name)}</p><p class="sub">${esc(sub)}</p>${price ? '' : `<p class="big">${esc(big)}</p>`}</div></div>
      ${price ? `<div class="pricebox"><span class="now">${esc(price.now)}<small>delivered</small></span><span class="was"><s>${esc(price.was)}</s><br><span class="save">Save ${esc(price.save)}</span></span></div>` : ''}
      <ul class="why">${reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <button class="btn" data-a="${act}">${esc(label)}</button></article>`;
  const show = (st, product, res) => {
    remove();
    const {alt, owned} = res;
    if (!alt && !owned) return;
    const a = alt?.item;
    host = document.createElement('wearwise-assistant');
    if (!EXT) host.setAttribute('data-web', '');
    const root = host.attachShadow({mode: 'closed'});
    const anchor = document.querySelector('[data-wearwise-anchor]');
    const reasons = a ? [...alt.m.reasons.filter(r => !/cheaper including delivery/.test(r)), ...(res.more ? [`${res.more} more cheaper option${res.more > 1 ? 's' : ''} in the app`] : [])] : [];
    const phone = (anchor ? anchor.clientWidth : innerWidth) < 520;
    lastShow = [st, product, res]; wasPhone = phone;
    const price = a && {now: D.money(D.total(a)), was: D.money(res.original), save: D.money(res.original - D.total(a))};
    const bar = anchor && anchor.querySelector('.banner');
    const top = bar ? bar.offsetTop + bar.offsetHeight + 8 : (phone ? 8 : 12);
    root.innerHTML = `<style>${CSS}</style><div style="top:${top}px" class="stack ${anchor ? 'anchored' : ''} ${phone ? 'phone' : ''}">${(a ? card('Cheaper · kinder', pic(a.id), a.name, `${a.brand} · ${a.source}`, '', price, reasons, 'View in app', 'view') : '') +
        (owned ? card('Already yours', pic(owned.img), owned.name, 'Already in your wardrobe', 'Free to rewear', null, ['Similar item already owned', 'Style it instead of buying new'], 'View outfit inspiration', 'style', a ? .16 : 0) : '')}
    </div>`;
    root.addEventListener('click', e => {
      const act = e.target.closest('[data-a]')?.dataset.a;
      if (act === 'close') {
        e.stopPropagation();
        leave(e.target.closest('.card'), () => { if (!root.querySelector('.card')) { dismissedFor = location.href; remove(); } });
      }
      if (act === 'view') window.open(`${st.appUrl}#product=${a.id}`, '_blank', 'noopener');
      if (act === 'style') window.open(`${st.appUrl}#inspo=${encodeURIComponent(owned.id)}`, '_blank', 'noopener');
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
    const alert = {id, at: Date.now(), shop: document.querySelector('meta[name="wearwise-demo-shop"]') ? 'NORTHLANE demo shop' : location.hostname,
      product: product.name, price: res.original, altId: res.alt?.item.id || null, more: res.more || 0, ownedId: res.owned?.id || null, url: location.href};
    if (!EXT) {   /* web mode: the app picks these up from the shared site storage when it next opens (or straight away if open) */
      try { const list = JSON.parse(localStorage.getItem(PENDING) || '[]').filter(a => a.id !== id); localStorage.setItem(PENDING, JSON.stringify([alert, ...list].slice(0, 40))); } catch {}
      return;
    }
    const cur = await get();
    if (!cur) return;
    await set({alerts: [alert, ...cur.alerts.filter(a => a.id !== id)].slice(0, 40)});
  };

  /* ---------- 5. Run on load, on URL changes (single-page shops) and when preferences change ---------- */
  let dismissedFor = null, lastUrl = location.href, current = null;
  const run = async (force = false) => {
    if (!EXT && document.documentElement.hasAttribute(mark)) { remove(); stop(); return; }
    const product = detect();
    const st = await get();
    if (!st) return;
    const res = product ? evaluate(st, product) : {alt: null, owned: null};
    current = {product, res};
    if (!product || (!force && dismissedFor === location.href)) { if (!product) remove(); return; }
    const sig = JSON.stringify([location.href, res.alt?.item.id, res.more, res.owned?.id, res.original]);
    if (!force && host && sig === shownSig) return;   /* nothing changed: don't replay the animation */
    show(st, product, res);
    shownSig = sig;
    record(product, res);
  };
  if (EXT) run(); else setTimeout(run, 600);   /* web mode: a short pause so the pop-up visibly arrives after the page */
  /* Switch between the phone banner and the full card when the page width changes (e.g. the demo shop's Phone view). */
  new ResizeObserver(() => { if (!host || !lastShow) return; const a = document.querySelector('[data-wearwise-anchor]'); if (((a ? a.clientWidth : innerWidth) < 520) !== wasPhone) show(...lastShow); })
    .observe(document.querySelector('[data-wearwise-anchor]') || document.documentElement);
  timers.push(setInterval(() => { if (location.href !== lastUrl) { lastUrl = location.href; run(); } }, 1000));
  if (!EXT) { addEventListener('storage', e => { if (e.key === D.KEY) run(); }); return; }
  chrome.storage.onChanged.addListener(c => { if (c.prefs || c.notifications || c.wardrobe || c.paused) run(); });
  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg.type === 'status') reply({product: current?.product || null, alt: current?.res.alt?.item.name || null, owned: current?.res.owned?.name || null});
    if (msg.type === 'show') { dismissedFor = null; run(true); reply({ok: true}); }
  });
})();
