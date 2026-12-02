const defaults = {
  prefs: {price: true, style: false, material: false, second: true, styles: [], materials: []},
  notifications: {browser: true}, appUrl: 'https://khaj123.github.io/Wearwise/', linked: false, paused: false
};
const $ = id => document.getElementById(id);
const openTab = url => chrome.tabs.create({url});

chrome.storage.local.get(defaults, st => {
  const p = st.prefs;
  const list = [
    ['Affordability', p.price], ['Style' + (p.style && p.styles.length ? `: ${p.styles.join(', ')}` : ''), p.style],
    ['Materials' + (p.material && p.materials.length ? `: ${p.materials.join(', ')}` : ''), p.material], ['Second-hand', p.second]
  ];
  $('prefs').innerHTML = list.map(([t, on]) => `<span class="chip ${on ? '' : 'off'}">${on ? '✓ ' : ''}${t.replace(/[<>&]/g, '')}</span>`).join('');
  $('link-note').innerHTML = st.linked
    ? 'Synced from the wearwise app. Change them in the app under <strong>You</strong>.'
    : '<span class="warn">Not linked yet.</span> Open the wearwise app once (with this extension on) to use your own preferences and wardrobe.';
  const active = !st.paused && st.notifications.browser !== false;
  $('active').setAttribute('aria-checked', String(!st.paused));
  if (st.notifications.browser === false) $('link-note').innerHTML += '<br><span class="warn">Browser notifications are turned off in the app.</span>';
  $('active').onclick = () => {
    const paused = $('active').getAttribute('aria-checked') === 'true';
    chrome.storage.local.set({paused});
    $('active').setAttribute('aria-checked', String(!paused));
  };
  $('open').onclick = () => openTab(st.appUrl);
  $('demo').onclick = () => openTab(new URL('demo/store.html', st.appUrl).href);

  chrome.tabs.query({active: true, currentWindow: true}, ([tab]) => {
    if (!tab) return;
    chrome.tabs.sendMessage(tab.id, {type: 'status'}, res => {
      if (chrome.runtime.lastError || !res) { $('page').textContent = 'Not a shop page'; $('page-detail').textContent = 'wearwise checks product pages on shopping sites.'; return; }
      if (!res.product) { $('page').textContent = 'No product found here'; $('page-detail').textContent = 'Open a clothing product page to get suggestions.'; return; }
      $('page').textContent = res.product.name;
      $('page-detail').textContent = !active ? 'The assistant is paused.'
        : [res.alt && `Kinder alternative: ${res.alt}`, res.owned && `You already own: ${res.owned}`].filter(Boolean).join(' · ') || 'Nothing matches your preferences, so no pop-up.';
      if (active && (res.alt || res.owned)) {
        $('reshow').classList.remove('hidden');
        $('reshow').onclick = () => chrome.tabs.sendMessage(tab.id, {type: 'show'}, () => window.close());
      }
    });
  });
});
