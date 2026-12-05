/* =========================================================
   Lightweight, cookie-free visitor analytics → your n8n
   Events land in the n8n Data Table "portfolio_visits".
   - No cookies, no IP addresses, no third-party scripts.
   - Exclude your own visits: open the site once with ?notrack=1
     (undo with ?notrack=0).
   ========================================================= */
(() => {
  'use strict';

  const ENDPOINT = 'https://n8n-d7yx.srv1842740.hstgr.cloud/webhook/portfolio-track';

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } }
  };

  const q = new URLSearchParams(location.search).get('notrack');
  if (q === '1') store.set('pf-notrack', '1');
  if (q === '0') store.del('pf-notrack');

  const disabled = store.get('pf-notrack') === '1'
    || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    || navigator.webdriver;

  let visitorId = store.get('pf-vid');
  const isNew = !visitorId;
  if (!visitorId) {
    visitorId = 'v-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    store.set('pf-vid', visitorId);
  }

  const device = (() => {
    const w = Math.min(screen.width, screen.height);
    if (/Mobi|Android|iPhone/i.test(navigator.userAgent) || w < 600) return 'mobile';
    if (/iPad|Tablet/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && w < 1100)) return 'tablet';
    return 'desktop';
  })();

  const referrer = (() => {
    try {
      if (!document.referrer) return 'direct';
      const r = new URL(document.referrer);
      if (r.hostname === location.hostname) return 'direct';
      return r.origin + r.pathname;
    } catch { return 'direct'; }
  })();

  const sentOnce = new Set();
  function track(event, { once = false } = {}) {
    if (disabled) return;
    if (once && sentOnce.has(event)) return;
    sentOnce.add(event);
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event,
          visitorId,
          isNew: event === 'pageview' && isNew,
          page: location.pathname,
          referrer,
          device,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
          language: navigator.language || ''
        }),
        keepalive: true,
        mode: 'cors',
        credentials: 'omit'
      }).catch(() => {});
    } catch { /* never break the page */ }
  }

  window.pfTrack = track;

  track('pageview', { once: true });

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href$=".pdf"]');
    if (a) track('cv_download');
  }, { capture: true });
})();
