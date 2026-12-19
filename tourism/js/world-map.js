/* ============================================================
   Bharat Darshan — header world map explorer
   ------------------------------------------------------------
   Header ke "Map" button se ek dropdown panel khulta hai:
     World -> India -> State -> District -> places
   State / district khulne ke baad bhi boundary ke doosre states par
   hover par naam dikhta hai aur double-click se map un states par
   focus ho jata hai (bounded drag + wheel + touch pinch/two-finger pan).
   Go button har level par sahi page kholta hai:
     world    -> index (India tourism page)
     country  -> index
     state    -> #s=<slug> (state-wise filtered places)
     district -> #s=<slug>&d=<district>
   Abhi sirf India ka full drill-down enabled hai; baaki desh
   click karne par "coming soon" message dikhta hai.
   ============================================================ */
(function () {
  'use strict';

  const scriptEl = document.currentScript ||
    document.querySelector('script[src*="world-map.js"]');
  const SITE_ROOT = scriptEl
    ? new URL('../', scriptEl.src)
    : new URL('./', location.href);

  const W = 1000;
  const H = 520;
  const K_MIN = 0.6;
  const K_MAX = 140;
  const PINCH_POWER = 2.0;   // pinch zoom sensitivity (1.0 = linear, >1 = stronger feel)
  const WHEEL_PINCH_BOOST = 3.0;  // trackpad pinch (ctrl+wheel) delta chhote hote hain
  const DOUBLE_TAP_ZOOM = 1.7;    // globe double-tap zoom step (basic strength)
  const GLOBE_TAP_DELAY = 320;    // single tap action itna wait kare taaki double tap jeet jaye
  const GLOBE_DTAP_WINDOW = 300;  // do taps ke beech max gap (ms)
  const GLOBE_DTAP_DIST = 34;     // double tap point tolerance (CSS px)

  const D3_SRC = 'https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js';
  const TOPO_SRC = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
  const WORLD_SRC = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

  /* admin1.js me Andaman ka naam chhota hai; tourism index me poora naam. */
  const STATE_ALIASES = {
    'Andaman and Nicobar': 'Andaman and Nicobar Islands'
  };

  /* GeoJSON district naam -> tourism data district naam (jo index.json me hai).
     Exact naam match pehle try hota hai; ye table renamed / alternate
     spellings ke liye hai. */
  const DISTRICT_ALIASES = {
    'Nicobars': ['Nicobar'],
    'South Andaman': ['Port Blair'],

    'Y.S.R. Kadapa': ['Kadapa'],
    'S.P.S. Nellore': ['Nellore'],

    'Upper Dibang Valley': ['Dibang Valley'],

    'Baloda Bazar': ['Baloda Bazar-Bhatapara'],
    'Dakshin Bastar Dantewada': ['Dantewada'],
    'Kabeerdham': ['Kabirdham'],
    'Uttar Bastar Kanker': ['Kanker'],

    'Delhi': ['Delhi', 'New Delhi', 'Central Delhi', 'North Delhi',
      'North West Delhi', 'Old Delhi', 'South Delhi', 'South East Delhi',
      'South West Delhi', 'West Delhi', 'North East Delhi', 'Shahdara'],

    'Kutch': ['Kachchh', 'Kutch'],
    'Mehsana': ['Mahesana', 'Mehsana'],
    'Gurugram': ['Gurugram', 'Gurgaon'],

    'Bandipora': ['Bandipore'],
    'Punch': ['Poonch'],

    'Saraikela-Kharsawan': ['Seraikela Kharsawan'],

    'Bagalkote': ['Bagalkot'],
    'Chamarajanagara': ['Chamarajanagar'],
    'Chikkamagaluru': ['Chikmagalur'],
    'Mysuru': ['Mysuru', 'Mysore'],
    'Shivamogga': ['Shivamogga', 'Shimoga'],
    'Bengaluru Rural': ['Bengaluru', 'Bengaluru Urban', 'Bengaluru North',
      'Bengaluru South'],

    'Kargil': ['Kargil', 'Drass'],
    'Leh': ['Leh', 'Nubra', 'Zanskar'],

    'Aurangabad': ['Chhatrapati Sambhajinagar'],
    'Ahmednagar': ['Ahmednagar', 'Ahilyanagar'],
    'Osmanabad': ['Osmanabad', 'Dharashiv'],
    'Mumbai': ['Mumbai', 'Mumbai City', 'Mumbai Suburban'],
    'Mumbai Suburban': ['Mumbai Suburban'],

    'Deogarh': ['Debagarh'],
    'Nabarangapur': ['Nabarangpur'],
    'Sundargarh': ['Sundergarh'],

    'Ferozepur': ['Firozpur'],
    'S.A.S. Nagar': ['Sahibzada Ajit Singh Nagar'],

    'Ganganagar': ['Sri Ganganagar'],
    'Hanumangarh': ['Hanumangarh'],

    'East Sikkim': ['Gangtok', 'Pakyong'],
    'West Sikkim': ['Gyalshing', 'Soreng'],
    'North Sikkim': ['Mangan'],
    'South Sikkim': ['Namchi'],

    'Kancheepuram': ['Kanchipuram'],
    'Thiruvallur': ['Tiruvallur'],
    'Thiruvarur': ['Tiruvarur'],
    'Thoothukkudi': ['Thoothukudi'],

    'Komaram Bheem': ['Komaram Bheem Asifabad'],
    'Warangal Rural': ['Warangal', 'Hanamkonda'],
    'Warangal Urban': ['Warangal', 'Hanamkonda'],

    'Unokoti': ['Unakoti'],

    'Baghpat': ['Bagpat'],
    'Bhadohi': ['Sant Ravidas Nagar'],
    'Shrawasti': ['Shravasti']
  };

  const CAT_EMOJI = {
    Fort: '🏰', Palace: '👑', Temple: '🛕', Lake: '🌊', Wildlife: '🐅',
    Waterfall: '💧', Museum: '🏛️', Monument: '🗿', Stepwell: '🪜',
    Garden: '🌳', 'Hill Station': '⛰️', Cave: '🕳️', Dargah: '🕌',
    Desert: '🏜️', 'Heritage Town': '🏘️', Nature: '🍃', Festival: '🎉'
  };

  function norm(value) {
    return String(value || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function compact(value) {
    return norm(value).replace(/ /g, '');
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  const ALIAS_BY_KEY = {};
  Object.keys(DISTRICT_ALIASES).forEach((key) => {
    ALIAS_BY_KEY[compact(key)] = DISTRICT_ALIASES[key];
  });

  function editDistance(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    let cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = cur; cur = tmp;
    }
    return prev[n];
  }

  function similarity(a, b) {
    const ca = compact(a), cb = compact(b);
    if (!ca || !cb) return 0;
    if (ca === cb) return 1;
    const dist = editDistance(ca, cb);
    return 1 - dist / Math.max(ca.length, cb.length);
  }

  /* ---------------------------------------------------------- markup */

  const PANEL_HTML = `
    <div class="wm-shell">
      <div class="wm-top">
        <button class="wm-back" id="wmBack" type="button" hidden>← World</button>
        <div class="wm-crumb" id="wmCrumb" aria-live="polite">World</div>
        <button class="wm-go" id="wmGo" type="button" disabled>Go →</button>
      </div>
      <div class="wm-body">
        <div class="wm-canvas" id="wmCanvas" aria-label="Interactive world map explorer">
          <div class="wm-loading" id="wmLoading">Map load ho raha hai…</div>
          <div class="wm-tip" id="wmTip" role="status" aria-live="polite">
            <span id="wmTipName"></span>
            <small id="wmTipSub"></small>
          </div>
          <div class="wm-zoom-ctl" role="group" aria-label="Map zoom controls">
            <button type="button" id="wmZoomIn" title="Zoom in (+)" aria-label="Zoom in">+</button>
            <button type="button" id="wmZoomOut" title="Zoom out (−)" aria-label="Zoom out">−</button>
            <button type="button" id="wmZoomReset" title="Reset zoom (0)" aria-label="Reset zoom">⟲</button>
          </div>
        </div>
        <aside class="wm-side" id="wmSide" aria-live="polite"></aside>
      </div>
    </div>`;

  function ensureMarkup() {
    let btn = document.getElementById('worldMapToggle');
    if (!btn) {
      const actions = document.querySelector('.header-actions');
      if (actions) {
        btn = document.createElement('button');
        btn.className = 'map-toggle';
        btn.id = 'worldMapToggle';
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'worldMapPanel');
        btn.title = 'Map se explore karein';
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none"
          stroke="currentColor" stroke-width="1.9" stroke-linecap="round"
          stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/>
          <path d="M9 4v14M15 6v14"/></svg>
          <span>Map</span>`;
        actions.insertBefore(btn, actions.firstChild);
      }
    }
    let panel = document.getElementById('worldMapPanel');
    if (!panel) {
      const header = document.querySelector('.site-header');
      if (header) {
        panel = document.createElement('div');
        panel.className = 'world-map-panel';
        panel.id = 'worldMapPanel';
        panel.hidden = true;
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-label', 'World map explorer');
        panel.innerHTML = PANEL_HTML;
        header.appendChild(panel);
      }
    }
    return { btn, panel };
  }

  /* ---------------------------------------------------------- state */

  const ctx = {
    btn: null,
    panel: null,
    canvas: null,
    tip: null,
    tipName: null,
    tipSub: null,
    crumb: null,
    backBtn: null,
    goBtn: null,
    loading: null,
    initialized: false,
    open: false,

    level: 0,          // 0 = world, 1 = India (states), 2 = districts
    country: null,
    stateName: null,   // admin-1 name (e.g. "Andaman and Nicobar")
    stateMeta: null,   // index.json entry
    selectedGeoName: '',
    selectedLabel: '',
    selectedFeat: null,
    selectedTourism: [],   // tourism district names (exact)
    currentDistricts: null,
    busy: false,
    sideToken: 0,
    goHref: '',
    drag: null,
    suppressUntil: 0,
    gestureMode: null,   // 'drag' | 'pinch' | 'wheel' | null
    lastClientX: 0,
    lastClientY: 0,
    animating: false,
    lastEnterAt: 0,
    lastEnterName: '',
    tipHoldUntil: 0,
    tapName: '',
    tapAt: 0,
    levelBounds: null,

    svg: null,
    pathGen: null,
    zoomLayer: null,
    countryLayer: null,
    stateLayer: null,
    districtLayer: null,
    labelLayer: null,
    districtLabels: [],
    stateLabels: [],
    lastLabelK: 0,
    view: { k: 1, x: 0, y: 0 },
    worldBaseK: 0,
    globeDblDir: 1,     // 1 = zoom-in phase, -1 = zoom-out phase
    globeDblCount: 0,   // 0..2 double-tap zoom levels
    worldFeatures: null,
    statesFeatures: null
  };

  /* ---------------------------------------------------------- data */

  let indexPromise = null;
  let depsPromise = null;
  let worldPromise = null;
  let statesPromise = null;
  let districtsPromise = null;
  const stateDataCache = new Map();
  const stateDataLoading = new Map();

  function fetchJson(url) {
    return fetch(url).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetchJson(new URL('data/index.json', SITE_ROOT).href)
        .catch((err) => { indexPromise = null; throw err; });
    }
    return indexPromise;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-wm-src="${src}"]`);
      if (existing && existing.dataset.loaded === '1') { resolve(); return; }
      const el = document.createElement('script');
      el.src = src;
      el.async = true;
      el.dataset.wmSrc = src;
      el.onload = () => { el.dataset.loaded = '1'; resolve(); };
      el.onerror = () => { el.remove(); reject(new Error('Script load fail: ' + src)); };
      document.head.appendChild(el);
    });
  }

  function ensureDeps() {
    if (depsPromise) return depsPromise;
    depsPromise = Promise.all([
      window.d3 ? Promise.resolve() : loadScript(D3_SRC),
      window.topojson ? Promise.resolve() : loadScript(TOPO_SRC)
    ]).catch((err) => { depsPromise = null; throw err; });
    return depsPromise;
  }

  function loadWorldCountries() {
    if (worldPromise) return worldPromise;
    worldPromise = ensureDeps()
      .then(() => fetch(WORLD_SRC))
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((topo) => {
        const obj = topo.objects.countries;
        return window.topojson.feature(topo, obj).features;
      })
      .catch((err) => { worldPromise = null; throw err; });
    return worldPromise;
  }

  function loadIndiaStates() {
    if (statesPromise) return statesPromise;
    statesPromise = loadScript(new URL('data/map/india-states.js', SITE_ROOT).href)
      .then(() => {
        const fc = window.__INDIA_STATES__;
        if (!fc || !Array.isArray(fc.features)) throw new Error('India states data missing');
        return fc.features;
      })
      .catch((err) => { statesPromise = null; throw err; });
    return statesPromise;
  }

  function loadIndiaDistricts() {
    if (districtsPromise) return districtsPromise;
    districtsPromise = ensureDeps()
      .then(() => loadScript(new URL('data/map/india-districts.js', SITE_ROOT).href))
      .then(() => {
        const topo = window.__INDIA_DISTRICTS__;
        if (!topo || !topo.objects || !topo.objects.india) throw new Error('India districts data missing');
        return window.topojson.feature(topo, topo.objects.india).features;
      })
      .catch((err) => { districtsPromise = null; throw err; });
    return districtsPromise;
  }

  function loadStateData(slug) {
    if (stateDataCache.has(slug)) return Promise.resolve(stateDataCache.get(slug));
    if (stateDataLoading.has(slug)) return stateDataLoading.get(slug);
    const url = new URL(`data/${slug}.json`, SITE_ROOT).href;
    const promise = fetchJson(url)
      .then((data) => {
        stateDataCache.set(slug, data);
        stateDataLoading.delete(slug);
        return data;
      })
      .catch((err) => {
        stateDataLoading.delete(slug);
        throw err;
      });
    stateDataLoading.set(slug, promise);
    return promise;
  }

  /* ---------------------------------------------------------- helpers */

  function setCrumb(text) {
    if (ctx.crumb) ctx.crumb.textContent = text || '';
  }

  function setSide(html) {
    const el = document.getElementById('wmSide');
    if (el) el.innerHTML = html;
  }

  function setGo(href, label, title) {
    ctx.goHref = href || '';
    if (!ctx.goBtn) return;
    ctx.goBtn.disabled = !href;
    ctx.goBtn.textContent = label || 'Go →';
    ctx.goBtn.title = title || '';
  }

  function setBack(visible, label) {
    if (!ctx.backBtn) return;
    ctx.backBtn.hidden = !visible;
    if (label) ctx.backBtn.textContent = label;
  }

  function setBusy(value) {
    ctx.busy = !!value;
    if (ctx.canvas) ctx.canvas.classList.toggle('wm-busy', ctx.busy);
  }

  function setCanvasLevel(level) {
    if (!ctx.canvas) return;
    ctx.canvas.classList.toggle('wm-level-1', level === 1);
    ctx.canvas.classList.toggle('wm-level-2', level === 2);
    ctx.canvas.classList.toggle('wm-drilled', level > 0);
  }

  function showLoading(text) {
    if (!ctx.loading) return;
    ctx.loading.textContent = text || '';
    ctx.loading.hidden = !text;
  }

  function showTip(name, sub) {
    if (!ctx.tip) return;
    ctx.tipName.textContent = name || '';
    ctx.tipSub.textContent = sub || '';
    ctx.tipSub.hidden = !sub;
    ctx.tip.classList.add('show');
  }

  function moveTip(event) {
    if (!ctx.canvas || !ctx.tip) return;
    if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
      ctx.lastClientX = event.clientX;
      ctx.lastClientY = event.clientY;
    }
    const rect = ctx.canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;
    const margin = 60;
    x = Math.min(rect.width - margin, Math.max(margin, x));
    y = Math.min(rect.height - 8, Math.max(54, y));
    ctx.tip.style.left = x + 'px';
    ctx.tip.style.top = y + 'px';
  }

  function hideTip() {
    ctx.tipHoldUntil = 0;
    if (ctx.tip) ctx.tip.classList.remove('show');
  }

  function hoverAllowed() {
    return !ctx.busy && !ctx.animating &&
      ctx.gestureMode !== 'drag' && ctx.gestureMode !== 'pinch';
  }

  function leaveTip() {
    if (ctx.gestureMode || ctx.animating) return;
    if (performance.now() < ctx.tipHoldUntil) return;
    hideTip();
  }

  function clickSuppressed() {
    return performance.now() < ctx.suppressUntil;
  }

  /* Click/dblclick point ko viewBox + map coordinates me store karo,
     taaki state open hote waqt wahi map point cursor ke neeche rahe. */
  function eventAnchor(event) {
    if (!ctx.svg || !window.d3 || !event) return null;
    if (!event.clientX && !event.clientY) return null;
    const p = window.d3.pointer(event, ctx.svg.node());
    if (!isFinite(p[0]) || !isFinite(p[1])) return null;
    return {
      sx: p[0], sy: p[1],
      mx: (p[0] - ctx.view.x) / ctx.view.k,
      my: (p[1] - ctx.view.y) / ctx.view.k
    };
  }

  function indexLink(slug, district, id) {
    const params = new URLSearchParams();
    if (slug) params.set('s', slug);
    if (district) params.set('d', district);
    if (id) params.set('id', id);
    return new URL('#' + params.toString(), SITE_ROOT).href;
  }

  function indexHomeLink() {
    return new URL('./', SITE_ROOT).href;
  }

  async function stateMetaFor(adminName) {
    const idx = await loadIndex();
    const wanted = compact(STATE_ALIASES[adminName] || adminName);
    return (idx.states || []).find((s) => compact(s.state) === wanted) || null;
  }

  function districtStateKey(adminName) {
    if (adminName === 'Andaman and Nicobar') return 'Andaman and Nicobar Islands';
    return adminName;
  }

  function resolveDistrictNames(stateMeta, geoName) {
    if (!stateMeta) return [];
    const pool = stateMeta.districts || [];
    const byCompact = new Map(pool.map((d) => [compact(d), d]));
    const out = [];
    const push = (name) => {
      if (!name) return;
      const exact = byCompact.get(compact(name));
      if (exact && !out.includes(exact)) out.push(exact);
    };

    push(geoName);
    const aliases = ALIAS_BY_KEY[compact(geoName)];
    if (Array.isArray(aliases)) aliases.forEach(push);
    else if (aliases) push(aliases);

    if (!out.length) {
      let best = [];
      let bestScore = 0;
      for (const d of pool) {
        const score = similarity(geoName, d);
        if (score > bestScore) { bestScore = score; best = [d]; }
        else if (score === bestScore && score > 0) best.push(d);
      }
      if (bestScore >= 0.84) best.forEach(push);
    }
    return out;
  }

  function countByDistrict(data) {
    const counts = new Map();
    if (!data || !Array.isArray(data.places)) return counts;
    data.places.forEach((p) => {
      const key = compact(p.district);
      if (!key) return;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }

  function placesForDistricts(data, names) {
    if (!data || !Array.isArray(data.places)) return [];
    if (!names.length) return [];
    const wanted = new Set(names.map(compact));
    return data.places
      .filter((p) => wanted.has(compact(p.district)))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  }

  /* ---------------------------------------------------------- transform */

  function applyTransform() {
    if (!ctx.zoomLayer) return;
    ctx.zoomLayer.attr(
      'transform',
      `translate(${ctx.view.x},${ctx.view.y}) scale(${ctx.view.k})`
    );
  }

  function applyView(k, x, y) {
    ctx.view.k = Math.min(K_MAX, Math.max(K_MIN, k));
    ctx.view.x = x;
    ctx.view.y = y;
    applyTransform();
    updateMapLabels();
  }

  function clampAxis(value, lo, hi, size, viewSize, k) {
    let min;
    let max;
    if (size <= viewSize) {
      // Content chhota hai: use poora viewport ke andar rakho.
      min = -lo * k;
      max = viewSize - hi * k;
    } else {
      // Content bada hai: viewport ko content ke andar rakho.
      min = viewSize - hi * k;
      max = -lo * k;
    }
    return Math.min(max, Math.max(min, value));
  }

  function clampToBounds(k, x, y) {
    const b = ctx.levelBounds;
    if (!b) return { k, x, y };
    const [[x0, y0], [x1, y1]] = b;
    const bw = Math.max(1, x1 - x0) * k;
    const bh = Math.max(1, y1 - y0) * k;
    return {
      k,
      x: clampAxis(x, x0, x1, bw, W, k),
      y: clampAxis(y, y0, y1, bh, H, k)
    };
  }

  function setView(k, x, y) {
    const ck = Math.min(K_MAX, Math.max(K_MIN, k));
    const c = clampToBounds(ck, x, y);
    applyView(c.k, c.x, c.y);
  }

  function setViewRaw(k, x, y) {
    applyView(k, x, y);
  }

  let zoomAnim = 0;
  let zoomAnimRaf = 0;

  function cancelZoomAnim() {
    zoomAnim++;
    ctx.animating = false;
    if (zoomAnimRaf) {
      cancelAnimationFrame(zoomAnimRaf);
      zoomAnimRaf = 0;
    }
  }

  /* Animation khatam hone par cursor ke neeche jo path hai uska tooltip
     dikhao — warna stationary cursor par tooltip hidden reh jata hai. */
  function refreshHoverAfterAnim() {
    if (ctx.gestureMode || ctx.busy) return;
    if (!ctx.lastClientX && !ctx.lastClientY) return;
    const el = document.elementFromPoint(ctx.lastClientX, ctx.lastClientY);
    const path = el && el.closest ? el.closest('.wm-country, .wm-state, .wm-district') : null;
    if (!path) { hideTip(); return; }
    path.dispatchEvent(new PointerEvent('pointerenter', {
      clientX: ctx.lastClientX,
      clientY: ctx.lastClientY
    }));
  }

  function zoomTo(features, duration, anchor) {
    cancelZoomAnim();
    const animId = zoomAnim;
    if (!ctx.svg || !ctx.pathGen) return;
    if (!features || !features.length) {
      setView(1, 0, 0);
      return;
    }
    const [[x0, y0], [x1, y1]] = ctx.pathGen.bounds({ type: 'FeatureCollection', features });
    const dx = Math.max(x1 - x0, 1);
    const dy = Math.max(y1 - y0, 1);
    const k = Math.min(120, Math.max(1, Math.min((W * 0.86) / dx, (H * 0.86) / dy)));
    let tx = W / 2 - (k * (x0 + x1)) / 2;
    let ty = H / 2 - (k * (y0 + y1)) / 2;
    if (anchor && isFinite(anchor.sx) && isFinite(anchor.sy) &&
        isFinite(anchor.mx) && isFinite(anchor.my)) {
      // Clicked map point ko cursor ke neeche hi rakho (zoom toward click).
      tx = anchor.sx - k * anchor.mx;
      ty = anchor.sy - k * anchor.my;
    }
    if (!duration) { setView(k, tx, ty); return; }
    ctx.animating = true;
    hideTip();
    const from = { k: ctx.view.k, x: ctx.view.x, y: ctx.view.y };
    const start = performance.now();
    const dur = duration;
    const step = (now) => {
      if (animId !== zoomAnim) return;
      const p = Math.min(1, (now - start) / dur);
      if (p >= 1) {
        zoomAnimRaf = 0;
        ctx.animating = false;
        setView(k, tx, ty);
        refreshHoverAfterAnim();
        return;
      }
      const e = 1 - Math.pow(1 - p, 3);
      setViewRaw(
        from.k + (k - from.k) * e,
        from.x + (tx - from.x) * e,
        from.y + (ty - from.y) * e
      );
      zoomAnimRaf = requestAnimationFrame(step);
    };
    zoomAnimRaf = requestAnimationFrame(step);
  }

  function zoomAbout(factor, cx, cy) {
    cancelZoomAnim();
    const k = Math.min(K_MAX, Math.max(K_MIN, ctx.view.k * factor));
    const lx = (cx - ctx.view.x) / ctx.view.k;
    const ly = (cy - ctx.view.y) / ctx.view.k;
    setView(k, cx - lx * k, cy - ly * k);
  }

  function zoomAboutCenter(factor) {
    zoomAbout(factor, W / 2, H / 2);
  }

  let globeTapAction = null;

  function cancelGlobeTapAction() {
    if (!globeTapAction) return;
    clearTimeout(globeTapAction.timer);
    globeTapAction = null;
  }

  function queueGlobeTapAction(fn) {
    cancelGlobeTapAction();
    const item = { fn: fn, timer: 0 };
    item.timer = setTimeout(function () {
      if (globeTapAction === item) globeTapAction = null;
      if (ctx.level === 0) fn();
    }, GLOBE_TAP_DELAY);
    globeTapAction = item;
  }

  function resetGlobeDoubleTapCycle() {
    ctx.globeDblDir = 1;
    ctx.globeDblCount = 0;
  }

  /* Globe (world) par single-finger double tap ka 4-step cycle:
     double tap 1-2 tapped point ke around ~1.7x zoom in (do level),
     double tap 3-4 utna hi zoom out karke base globe par wapas. Explicit
     zoom-out (two-finger tap / Shift + double-click) hamesha bahar le jata hai. */
  function globeDoubleTapZoom(cx, cy, forceZoomOut) {
    if (!ctx.svg || ctx.busy || ctx.animating) return;
    if (!isFinite(cx) || !isFinite(cy)) return;
    cancelZoomAnim();
    hideTip();
    const baseK = ctx.worldBaseK > 0 ? ctx.worldBaseK : 0;
    let zoomOut;
    if (forceZoomOut === true) {
      zoomOut = true;
      resetGlobeDoubleTapCycle();
    } else {
      zoomOut = ctx.globeDblDir < 0;
      if (zoomOut) {
        ctx.globeDblCount = Math.max(0, ctx.globeDblCount - 1);
        if (ctx.globeDblCount === 0) ctx.globeDblDir = 1;
      } else {
        ctx.globeDblCount = Math.min(2, ctx.globeDblCount + 1);
        if (ctx.globeDblCount >= 2) ctx.globeDblDir = -1;
      }
    }
    let factor = zoomOut ? (1 / DOUBLE_TAP_ZOOM) : DOUBLE_TAP_ZOOM;
    if (zoomOut && baseK > 0) {
      // Zoom out kabhi base globe view se chhota na ho.
      const minFactor = baseK / ctx.view.k;
      if (minFactor > factor) factor = minFactor;
    }
    zoomAbout(factor, cx, cy);
    ctx.suppressUntil = performance.now() + 280;
  }

  /* ---------------------------------------------------------- drawing */

  function initSvg() {
    const canvas = ctx.canvas;
    const d3 = window.d3;
    const old = canvas.querySelector('svg.wm-svg');
    if (old) old.remove();

    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    canvas.insertBefore(svgEl, canvas.firstChild);
    ctx.svg = d3.select(svgEl)
      .attr('class', 'wm-svg')
      .attr('viewBox', `0 0 ${W} ${H}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('role', 'img')
      .attr('aria-label', 'Interactive map: World to country to state to district');
    svgEl.style.touchAction = 'none';

    const projection = d3.geoNaturalEarth1()
      .fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' });
    ctx.pathGen = d3.geoPath(projection);

    ctx.zoomLayer = ctx.svg.append('g').attr('class', 'wm-zoom-layer');
    ctx.zoomLayer.append('path').datum({ type: 'Sphere' })
      .attr('class', 'wm-ocean').attr('d', ctx.pathGen);
    ctx.zoomLayer.append('path').datum(d3.geoGraticule10())
      .attr('class', 'wm-graticule').attr('d', ctx.pathGen);

    ctx.countryLayer = ctx.zoomLayer.append('g').attr('class', 'wm-countries');
    ctx.stateLayer = ctx.zoomLayer.append('g').attr('class', 'wm-states');
    ctx.districtLayer = ctx.zoomLayer.append('g').attr('class', 'wm-districts');
    ctx.labelLayer = ctx.zoomLayer.append('g').attr('class', 'wm-labels');

    bindDrag();
  }

  function drawWorld(features) {
    const d3 = window.d3;
    ctx.countryLayer.selectAll('*').remove();
    ctx.countryLayer
      .selectAll('path')
      .data(features)
      .join('path')
      .attr('class', (d) => {
        const name = (d.properties && d.properties.name) || '';
        return 'wm-country' + (name === 'India' ? ' is-india' : '');
      })
      .attr('d', ctx.pathGen)
      .on('pointerenter', function (event, d) {
        if (ctx.level !== 0 || !hoverAllowed()) return;
        const name = (d.properties && d.properties.name) || 'Unknown';
        showTip(name, name === 'India' ? 'Click karein — full map available' : 'Abhi sirf India available hai');
        moveTip(event);
      })
      .on('pointermove', moveTip)
      .on('pointerleave', leaveTip)
      .on('click', function (event, d) {
        event.stopPropagation();
        if (clickSuppressed() || ctx.animating || ctx.busy || ctx.level !== 0) return;
        const name = (d.properties && d.properties.name) || 'Unknown';
        const anchor = eventAnchor(event);
        // Single tap/click ka action thoda wait karta hai; agar usi point par
        // doosra tap aaya to double-tap zoom jeet jata hai.
        queueGlobeTapAction(function () {
          if (ctx.level !== 0 || ctx.busy) return;
          if (name === 'India') enterCountry(anchor);
          else showUnsupportedCountry(name);
        });
      });
  }

  function drawStates(features) {
    const d3 = window.d3;
    ctx.stateLayer.selectAll('*').remove();
    const paths = ctx.stateLayer
      .selectAll('path')
      .data(features)
      .join('path')
      .attr('class', 'wm-state')
      .attr('d', ctx.pathGen)
      .on('pointerenter', function (event, d) {
        if (ctx.level < 1 || !hoverAllowed()) return;
        const name = (d.properties && d.properties.name) || 'Unknown';
        const label = STATE_ALIASES[name] || name;
        const type = (d.properties && d.properties.type_en) || 'State / UT';
        const hint = ctx.level === 2 && name !== ctx.stateName ? ' · Double-click karein' : '';
        showTip(label, type + hint);
        moveTip(event);
      })
      .on('pointermove', moveTip)
      .on('pointerleave', leaveTip)
      .on('click', function (event, d) {
        event.stopPropagation();
        if (clickSuppressed() || ctx.animating || ctx.busy) return;
        const name = (d.properties && d.properties.name) || 'Unknown';
        if (ctx.level === 1) {
          enterState(name, eventAnchor(event));
          return;
        }
        if (ctx.level !== 2 || name === ctx.stateName) return;
        // Mobile/touch: koi hover nahi hota, isliye single tap par state ka
        // naam + double-click hint dikhao. Doosra tap (within 500ms) state
        // switch kar dega (native dblclick bhi isi ko trigger karta hai).
        const label = STATE_ALIASES[name] || name;
        const type = (d.properties && d.properties.type_en) || 'State / UT';
        showTip(label, type + ' · Double-click karein');
        if (event && typeof event.clientX === 'number') moveTip(event);
        ctx.tipHoldUntil = performance.now() + 1800;
        const now = performance.now();
        if (ctx.tapName === name && now - ctx.tapAt < 500) {
          ctx.tapName = '';
          ctx.tapAt = 0;
          ctx.tipHoldUntil = 0;
          enterState(name, eventAnchor(event));
        } else {
          ctx.tapName = name;
          ctx.tapAt = now;
        }
      })
      .on('dblclick', function (event, d) {
        event.stopPropagation();
        event.preventDefault();
        if (clickSuppressed() || ctx.busy || ctx.animating || ctx.level < 1) return;
        const name = (d.properties && d.properties.name) || 'Unknown';
        if (ctx.level === 2 && name === ctx.stateName) {
          // Pehla click isi state ko khol chuka hai — usi opening animation
          // ko reset karke cursor anchor mat bigado.
          if (ctx.animating ||
              (performance.now() - ctx.lastEnterAt < 700 && ctx.lastEnterName === name)) {
            return;
          }
          resetZoom();
          return;
        }
        enterState(name, eventAnchor(event));
      });
    buildStateLabels(features, paths.nodes());
  }

  function drawDistricts(features) {
    const d3 = window.d3;
    clearMapLabels();
    ctx.districtLayer.selectAll('*').remove();
    const paths = ctx.districtLayer
      .selectAll('path')
      .data(features)
      .join('path')
      .attr('class', 'wm-district')
      .attr('d', ctx.pathGen)
      .on('pointerenter', function (event, d) {
        if (ctx.level !== 2 || !hoverAllowed()) return;
        const geoName = (d.properties && d.properties.district) || 'Unknown';
        const names = resolveDistrictNames(ctx.stateMeta, geoName);
        if (ctx.selectedFeat === d) d3.select(this).classed('is-selected', true);
        showTip(
          names[0] || geoName,
          names.length > 1
            ? `${names.length} tourism districts` + (ctx.stateMeta ? ' · ' + ctx.stateMeta.state : '')
            : (ctx.stateMeta ? ctx.stateMeta.state : (ctx.stateName || 'District')) +
              (names.length ? '' : ' · tourism data nahi')
        );
        moveTip(event);
      })
      .on('pointermove', moveTip)
      .on('pointerleave', leaveTip)
      .on('click', function (event, d) {
        event.stopPropagation();
        if (clickSuppressed() || ctx.animating || ctx.busy || ctx.level !== 2) return;
        selectDistrictByFeat(d);
      });
    buildDistrictLabels(features, paths.nodes());
  }

  /* ---------------------------------------------------- state/district labels */
  /* High zoom par state aur district dono ke naam boundary ke andar hi dikhein
     ? pehle centroid nikalte hain (multi-polygon me sabse bade polygon ka),
     phir har zoom level par text ka bounding box check karte hain ki wo region
     ke fill ke andar fit hota hai ya nahi. Fit na ho to label hidden; isliye
     labels kabhi boundary se bahar ya ek doosre par overlap nahi karte. */
  const STATE_LABEL_MIN_K = 8;
  const DISTRICT_LABEL_MIN_K = 78;
  const LABEL_FONT_VB = 13.2;   // viewBox units me screen par text height
  let measureCtx = null;

  function measureCtx2d() {
    if (!measureCtx) {
      const cv = document.createElement('canvas');
      measureCtx = cv.getContext('2d');
    }
    return measureCtx;
  }

  function textWidthInFontUnits(line) {
    const m = measureCtx2d();
    if (!m) return line.length * 0.60;
    m.font = '700 100px "Segoe UI", system-ui, -apple-system, sans-serif';
    try { return (m.measureText(line).width || line.length * 60) / 100; }
    catch (err) { return line.length * 0.60; }
  }

  function pointInPath(pathEl, pt) {
    if (!pathEl) return false;
    try {
      if (pathEl.isPointInFill) {
        return pathEl.isPointInFill(new DOMPoint(pt[0], pt[1]));
      }
    } catch (err) { /* fallback below */ }
    try {
      const b = pathEl.getBBox();
      return pt[0] >= b.x && pt[0] <= b.x + b.width &&
             pt[1] >= b.y && pt[1] <= b.y + b.height;
    } catch (err) { return false; }
  }

  function labelLines(label) {
    const words = String(label || '').trim().split(/\s+/);
    if (words.length <= 1 || label.length <= 12) return [label];
    let bestSplit = 1;
    let bestDiff = Infinity;
    for (let s = 1; s < words.length; s++) {
      const a = words.slice(0, s).join(' ');
      const b = words.slice(s).join(' ');
      const diff = Math.abs(a.length - b.length);
      if (diff < bestDiff) { bestDiff = diff; bestSplit = s; }
    }
    return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
  }

  function labelPointForFeature(feature, pathEl) {
    let c = ctx.pathGen.centroid(feature);
    const inside = (pt) => pt && isFinite(pt[0]) && isFinite(pt[1]) && pointInPath(pathEl, pt);
    if (inside(c)) return c;
    // Multi-polygon (islands) me centroid sea me ho sakta hai ? largest
    // polygon ka centroid lo jo fill ke andar ho.
    const g = feature && feature.geometry;
    const polys = g && g.type === 'Polygon' ? [g.coordinates]
      : g && g.type === 'MultiPolygon' ? g.coordinates : [];
    let best = null;
    let bestArea = -1;
    for (const coords of polys) {
      try {
        const pf = { type: 'Feature', geometry: { type: 'Polygon', coordinates: coords } };
        const b = ctx.pathGen.bounds(pf);
        const area = Math.abs((b[1][0] - b[0][0]) * (b[1][1] - b[0][1]));
        if (area <= bestArea) continue;
        const c2 = ctx.pathGen.centroid(pf);
        if (inside(c2)) { bestArea = area; best = c2; }
      } catch (err) { /* ignore */ }
    }
    return best;
  }

  function clearMapLabels() {
    ctx.districtLabels = [];
    ctx.stateLabels = [];
    ctx.lastLabelK = 0;
    if (ctx.labelLayer) ctx.labelLayer.selectAll('*').remove();
  }

  function buildMapLabels(features, pathNodes, kind) {
    clearMapLabels();
    if (!ctx.labelLayer || !ctx.pathGen || !features || !features.length || !pathNodes) return;
    const isState = kind === 'state';
    const svgNS = 'http://www.w3.org/2000/svg';
    const layerNode = ctx.labelLayer.node();
    const items = [];
    features.forEach((feature, i) => {
      const pathEl = pathNodes[i];
      if (!pathEl) return;
      const props = (feature && feature.properties) || {};
      let label;
      if (isState) {
        const geoName = props.name || '';
        label = STATE_ALIASES[geoName] || geoName;
      } else {
        const geoName = props.district || '';
        const names = resolveDistrictNames(ctx.stateMeta, geoName);
        label = names.length === 1 ? names[0] : (geoName || names[0] || '');
      }
      label = String(label).replace(/\s+District$/i, '').trim();
      if (!label) return;
      const c = labelPointForFeature(feature, pathEl);
      if (!c || !isFinite(c[0]) || !isFinite(c[1])) return;
      const lines = labelLines(label);
      const textEl = document.createElementNS(svgNS, 'text');
      textEl.setAttribute('class', isState ? 'wm-state-label' : 'wm-district-label');
      textEl.setAttribute('aria-hidden', 'true');
      textEl.style.display = 'none';
      const tspans = lines.map((line) => {
        const ts = document.createElementNS(svgNS, 'tspan');
        ts.setAttribute('x', String(c[0]));
        ts.textContent = line;
        textEl.appendChild(ts);
        return ts;
      });
      layerNode.appendChild(textEl);
      const widths = lines.map(textWidthInFontUnits);
      items.push({
        el: textEl,
        pathEl,
        tspans,
        cx: c[0],
        cy: c[1],
        lineCount: lines.length,
        widthFactor: Math.max.apply(null, widths),
        label
      });
    });
    if (isState) ctx.stateLabels = items;
    else ctx.districtLabels = items;
    ctx.lastLabelK = 0;
    updateMapLabels();
  }

  function buildDistrictLabels(features, pathNodes) {
    buildMapLabels(features, pathNodes, 'district');
  }

  function buildStateLabels(features, pathNodes) {
    buildMapLabels(features, pathNodes, 'state');
  }

  function updateMapLabels() {
    if (!ctx.labelLayer) return;
    if (ctx.animating) return;
    const top = ctx.labelLayer.node();
    const labels = ctx.level === 1 ? ctx.stateLabels
      : ctx.level === 2 ? ctx.districtLabels : [];
    const minK = ctx.level === 1 ? STATE_LABEL_MIN_K : DISTRICT_LABEL_MIN_K;
    const k = ctx.view.k;
    if (!labels.length || k < minK) {
      if (ctx.lastLabelK !== -1) {
        top.style.display = 'none';
        ctx.lastLabelK = -1;
      }
      return;
    }
    if (top.style.display === 'none') top.style.display = '';
    // Har zoom change par labels ka size screen-constant rakhna hai;
    // 1% se chhota k change ho to fit recheck skip (drag me k same hota hai).
    if (ctx.lastLabelK > 0 && Math.abs(k - ctx.lastLabelK) / ctx.lastLabelK < 0.01) return;
    ctx.lastLabelK = k;
    const fontSize = LABEL_FONT_VB / k;
    const lineGap = fontSize * 1.12;
    const pad = fontSize * 0.22;
    for (const item of labels) {
      const width = item.widthFactor * fontSize + pad * 2;
      const height = item.lineCount * lineGap + pad * 2;
      const hw = width / 2;
      const hh = height / 2;
      const pts = [
        [item.cx, item.cy],
        [item.cx - hw, item.cy], [item.cx + hw, item.cy],
        [item.cx, item.cy - hh], [item.cx, item.cy + hh],
        [item.cx - hw, item.cy - hh], [item.cx + hw, item.cy - hh],
        [item.cx - hw, item.cy + hh], [item.cx + hw, item.cy + hh],
        [item.cx - hw, item.cy - hh / 2], [item.cx + hw, item.cy - hh / 2],
        [item.cx - hw, item.cy + hh / 2], [item.cx + hw, item.cy + hh / 2]
      ];
      let fits = true;
      for (const pt of pts) {
        if (!pointInPath(item.pathEl, pt)) { fits = false; break; }
      }
      item.el.style.display = fits ? '' : 'none';
      if (!fits) continue;
      item.el.setAttribute('font-size', fontSize.toFixed(4));
      item.el.setAttribute('stroke-width', (fontSize * 0.20).toFixed(4));
      const n = item.lineCount;
      item.tspans.forEach((ts, idx) => {
        ts.setAttribute('y', (item.cy + (idx - (n - 1) / 2) * lineGap).toFixed(3));
      });
    }
  }

  function featureBounds(features) {
    if (!ctx.pathGen || !features || !features.length) return null;
    try {
      const b = ctx.pathGen.bounds({ type: 'FeatureCollection', features });
      if (b && isFinite(b[0][0]) && isFinite(b[0][1]) &&
          isFinite(b[1][0]) && isFinite(b[1][1])) return b;
    } catch (err) { /* ignore */ }
    return null;
  }

  function sphereBounds() {
    if (ctx.pathGen) {
      try {
        const b = ctx.pathGen.bounds({ type: 'Sphere' });
        if (b && isFinite(b[0][0]) && isFinite(b[0][1]) &&
            isFinite(b[1][0]) && isFinite(b[1][1])) return b;
      } catch (err) { /* ignore */ }
    }
    return featureBounds(ctx.worldFeatures);
  }

  /* ---------------------------------------------------------- levels */

  async function openMap() {
    if (!ctx.initialized) {
      ctx.initialized = true;
      showLoading('Map load ho raha hai…');
      try {
        const features = await loadWorldCountries();
        ctx.worldFeatures = features;
        initSvg();
        ctx.levelBounds = sphereBounds();
        drawWorld(features);
        zoomTo(features, 0);
        ctx.worldBaseK = ctx.view.k;
        resetGlobeDoubleTapCycle();
        showLoading('');
        ctx.level = 0;
        setCanvasLevel(0);
        setCrumb('World');
        setBack(false);
        setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
      } catch (err) {
        console.error('World map load failed:', err);
        showLoading('Map load nahi hua. Internet check karke dobara try karein.');
        setSide(`<div class="wm-side-head"><h3>Map load nahi hua</h3>
          <p>Internet connection check karke panel dobara kholein.</p></div>`);
        ctx.initialized = false;
        return;
      }
    }
    if (ctx.level === 0) {
      setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
      renderWorldSide();
    }
  }

  async function showUnsupportedCountry(name) {
    ctx.sideToken++;
    hideTip();
    setSide(`<div class="wm-side-head"><h3>${esc(name)}</h3>
      <p>Abhi sirf <b>India</b> ke liye map drill-down available hai. India par click karein.</p></div>`);
  }

  async function renderWorldSide() {
    const token = ++ctx.sideToken;
    setSide(`<div class="wm-side-head"><h3>Bharat Darshan Map</h3>
      <p>Map par <b>India</b> par click karein — phir state → district → places.</p></div>
      <div class="wm-hint-list">
        <span>🌍 World</span><span>→</span><span>🇮🇳 India</span><span>→</span>
        <span>State</span><span>→</span><span>District</span>
      </div>`);
    try {
      const idx = await loadIndex();
      if (token !== ctx.sideToken) return;
      const states = idx.states || [];
      const districts = new Set();
      states.forEach((s) => (s.districts || []).forEach((d) => districts.add(s.slug + '|' + d)));
      setSide(`<div class="wm-side-head"><h3>Bharat Darshan Map</h3>
        <p>Map par <b>India</b> par click karein — phir state → district → places.</p></div>
        <div class="wm-stats">
          <div><b>${esc(idx.total || 0)}</b><span>Places</span></div>
          <div><b>${esc(states.length)}</b><span>States / UTs</span></div>
          <div><b>${esc(districts.size)}</b><span>Districts</span></div>
        </div>
        <div class="wm-hint-list">
          <span>🌍 World</span><span>→</span><span>🇮🇳 India</span><span>→</span>
          <span>State</span><span>→</span><span>District</span>
        </div>`);
    } catch (err) { /* stats optional */ }
  }

  async function enterCountry(anchor) {
    if (ctx.busy || ctx.level !== 0) return;
    setBusy(true);
    hideTip();
    setCrumb('India load ho raha hai…');
    showLoading('India ke states load ho rahe hain…');
    let states;
    try {
      states = await loadIndiaStates();
    } catch (err) {
      console.error('India states load failed:', err);
      showLoading('India ka map data load nahi hua.');
      setCrumb('World');
      setBusy(false);
      return;
    }
    showLoading('');
    ctx.statesFeatures = states;
    ctx.level = 1;
    ctx.country = 'India';
    ctx.stateName = null;
    ctx.stateMeta = null;
    resetSelectionState();
    clearMapLabels();
    ctx.districtLayer.selectAll('*').remove();
    setCanvasLevel(1);
    ctx.levelBounds = featureBounds(states) || sphereBounds();
    drawStates(states);
    zoomTo(states, 400, anchor);
    setBack(true, '← World');
    setCrumb(`India · ${states.length} states & UTs`);
    setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
    renderIndiaSide();
    setBusy(false);
  }

  async function renderIndiaSide() {
    const token = ++ctx.sideToken;
    let html = `<div class="wm-side-head"><h3>India</h3>
      <p>State ya UT par click karke districts dekhein.</p></div>`;
    try {
      const idx = await loadIndex();
      if (token !== ctx.sideToken) return;
      const states = idx.states || [];
      const uts = states.filter((s) => s.kind === 'UT').length;
      html += `<div class="wm-stats">
        <div><b>${esc(idx.total || 0)}</b><span>Places</span></div>
        <div><b>${esc(states.length)}</b><span>States / UTs</span></div>
        <div><b>${esc(Math.max(0, states.length - uts))}</b><span>States</span></div>
      </div>`;
    } catch (err) { /* ignore */ }
    html += `<div class="wm-hint-list">
      <span>🇮🇳 India</span><span>→</span><span>State</span><span>→</span><span>District</span><span>→</span><span>Places</span>
    </div>`;
    if (token === ctx.sideToken) setSide(html);
  }

  function resetSelectionState() {
    ctx.selectedGeoName = '';
    ctx.selectedLabel = '';
    ctx.selectedFeat = null;
    ctx.selectedTourism = [];
  }

  function clearDistrictHighlight() {
    if (!ctx.districtLayer) return;
    ctx.districtLayer.selectAll('path.wm-district').classed('is-selected', false);
  }

  async function enterState(adminName, anchor) {
    if (ctx.busy || (ctx.level !== 1 && ctx.level !== 2)) return;
    ctx.lastEnterAt = performance.now();
    ctx.lastEnterName = adminName;
    setBusy(true);
    hideTip();
    setCrumb(`${adminName} load ho raha hai…`);
    showLoading('Districts load ho rahe hain…');

    let allDistricts = [];
    let stateMeta = null;
    try {
      const results = await Promise.all([
        loadIndiaDistricts().catch((err) => {
          console.error('District data load failed:', err);
          return [];
        }),
        stateMetaFor(adminName).catch((err) => {
          console.error('State meta load failed:', err);
          return null;
        })
      ]);
      allDistricts = results[0] || [];
      stateMeta = results[1];
    } catch (err) {
      console.error('State load failed:', err);
    }

    const key = districtStateKey(adminName);
    const districts = allDistricts.filter(
      (f) => f.properties && f.properties.district && f.properties.st_nm === key
    );

    showLoading('');
    ctx.level = 2;
    ctx.stateName = adminName;
    ctx.stateMeta = stateMeta;
    resetSelectionState();
    ctx.currentDistricts = districts;
    setCanvasLevel(2);
    setBack(true, '← India');

    if (districts.length) {
      ctx.levelBounds = featureBounds(districts) || ctx.levelBounds;
      drawDistricts(districts);
      zoomTo(districts, 450, anchor);
    } else {
      clearMapLabels();
      ctx.districtLayer.selectAll('*').remove();
      const stateFeat = (ctx.statesFeatures || []).filter(
        (f) => f.properties && f.properties.name === adminName
      );
      const fallbackFeat = stateFeat.length ? stateFeat : (ctx.statesFeatures || []);
      ctx.levelBounds = featureBounds(fallbackFeat) || ctx.levelBounds;
      zoomTo(fallbackFeat, 450, anchor);
    }

    const label = stateMeta ? stateMeta.state : (STATE_ALIASES[adminName] || adminName);
    setCrumb(`India › ${label}` + (districts.length ? ` · ${districts.length} districts` : ''));

    if (stateMeta) {
      setGo(indexLink(stateMeta.slug), `Go · ${stateMeta.state}`,
        `${stateMeta.state} ke places kholein`);
    } else {
      setGo('', 'Go →', 'Is state ka tourism page abhi available nahi hai');
    }

    renderStateSide(adminName, stateMeta, districts);
    setBusy(false);
  }

  async function renderStateSide(adminName, stateMeta, districts) {
    const token = ++ctx.sideToken;
    if (!stateMeta) {
      const label = STATE_ALIASES[adminName] || adminName;
      setSide(`<div class="wm-side-head"><h3>${esc(label)}</h3>
        <p>Is state / UT ka tourism data abhi available nahi hai.</p></div>${districts && districts.length ? '' : `
        <div class="wm-empty">Baaki states ke liye map ya India list use karein.</div>`}`);
      return;
    }

    const meta = stateMeta;
    const tourismDistricts = (meta.districts || []).slice()
      .sort((a, b) => String(a).localeCompare(String(b)));

    setSide(`<div class="wm-side-head"><h3>${esc(meta.state)}</h3>
      <p>District chunein — us area ke places yahan dikhenge.</p></div>
      <div class="wm-stats">
        <div><b>${esc(meta.count || 0)}</b><span>Places</span></div>
        <div><b>${esc(districts ? districts.length : 0)}</b><span>Map districts</span></div>
        <div><b>${esc(tourismDistricts.length)}</b><span>Tourism districts</span></div>
      </div>
      <div class="wm-side-sub">Tourism districts</div>
      <div class="wm-dist-list" role="group" aria-label="${esc(meta.state)} ke districts">
        ${tourismDistricts.length
          ? tourismDistricts.map((d) => `<button type="button" class="wm-dist-btn" data-wm-district="${esc(d)}">
              <span>${esc(d)}</span><small data-wm-count="${esc(compact(d))}">…</small>
            </button>`).join('')
          : '<div class="wm-empty">Is state ke liye district list available nahi hai.</div>'}
      </div>`);

    let counts = null;
    try {
      counts = countByDistrict(await loadStateData(meta.slug));
    } catch (err) { /* counts optional */ }
    if (token !== ctx.sideToken) return;

    const side = document.getElementById('wmSide');
    if (!side) return;
    side.querySelectorAll('[data-wm-count]').forEach((el) => {
      if (!counts) { el.textContent = ''; return; }
      const n = counts.get(el.getAttribute('data-wm-count')) || 0;
      el.textContent = String(n);
      if (!n) el.classList.add('is-zero');
    });
  }

  function selectDistrictByFeat(feat) {
    if (!feat || !feat.properties) return;
    const geoName = feat.properties.district || '';
    const names = resolveDistrictNames(ctx.stateMeta, geoName);
    const label = names.length === 1
      ? names[0]
      : (names.length > 1 && names.indexOf(geoName) !== -1 ? geoName : (names[0] || geoName));
    applyDistrictSelection({
      geoName,
      feat,
      names,
      label
    });
  }

  function selectDistrictByName(name) {
    if (ctx.busy || ctx.level !== 2 || !name) return;
    if (!ctx.stateMeta) return;
    let feat = null;
    if (ctx.currentDistricts && ctx.currentDistricts.length) {
      feat = ctx.currentDistricts.find((f) => {
        const gn = f.properties && f.properties.district;
        return gn && resolveDistrictNames(ctx.stateMeta, gn).includes(name);
      }) || ctx.currentDistricts.find((f) => {
        const gn = f.properties && f.properties.district;
        return gn && compact(gn) === compact(name);
      }) || null;
    }
    if (feat) zoomTo([feat], 350);
    applyDistrictSelection({
      geoName: feat && feat.properties ? (feat.properties.district || name) : name,
      feat,
      names: [name],
      label: name
    });
  }

  function highlightDistrict(feat) {
    if (!ctx.districtLayer) return;
    const layer = ctx.districtLayer;
    layer.selectAll('path.wm-district').classed('is-selected', function (d) {
      return !!feat && d === feat;
    });
    if (feat) {
      layer.selectAll('path.wm-district').filter(function (d) { return d === feat; }).raise();
    }
  }

  async function applyDistrictSelection(info) {
    if (ctx.level !== 2) return;
    const names = (info.names || []).filter(Boolean);
    const stateMeta = ctx.stateMeta;
    const label = info.label || names[0] || info.geoName || 'District';

    ctx.selectedGeoName = info.geoName || label;
    ctx.selectedLabel = label;
    ctx.selectedFeat = info.feat || null;
    ctx.selectedTourism = names.slice();
    ctx.sideToken++;
    const token = ctx.sideToken;
    hideTip();
    highlightDistrict(ctx.selectedFeat);

    const stateLabel = stateMeta ? stateMeta.state : (STATE_ALIASES[ctx.stateName] || ctx.stateName || 'India');
    if (stateMeta && names.length) {
      setGo(indexLink(stateMeta.slug, names[0]),
        `Go · ${names[0]}`,
        `${names[0]} ke places page par kholein`);
    } else {
      setGo('', 'Go →', 'Is district ka tourism data available nahi hai');
    }
    setCrumb(`India › ${stateLabel} › ${label}`);

    const backBtnHtml = `<button type="button" class="wm-side-all" data-wm-all-districts>← Saare districts</button>`;

    if (!stateMeta) {
      setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
        <p>Is state ka tourism data abhi available nahi hai.</p></div>`);
      return;
    }

    const matchChips = names.length > 1
      ? `<div class="wm-side-note">Map area me ${names.length} tourism districts:</div>
         <div class="wm-match-list">
           ${names.map((n) => `<button type="button" class="wm-match-btn" data-wm-district="${esc(n)}">${esc(n)}</button>`).join('')}
         </div>`
      : '';

    if (!names.length) {
      setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
        <p>${esc(stateLabel)} · is map area ke liye tourism district match nahi mila.</p></div>
        ${matchChips}
        <div class="wm-empty">Side list se district chunein ya <b>Go</b> se state ke places kholein.</div>`);
      return;
    }

    setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
      <p>${esc(stateLabel)} · places load ho rahe hain…</p></div>
      ${matchChips}
      <div class="wm-place-skeleton"></div>`);

    let data;
    try {
      data = await loadStateData(stateMeta.slug);
    } catch (err) {
      console.error('State data load failed:', err);
      if (token !== ctx.sideToken) return;
      setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
        <p>Places load nahi hue. Dobara try karein.</p></div>${matchChips}`);
      return;
    }
    if (token !== ctx.sideToken) return;

    const places = placesForDistricts(data, names);

    if (!places.length) {
      setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
        <p>${esc(stateLabel)} · is district me abhi koi tourist place nahi hai.</p></div>
        ${matchChips}
        <div class="wm-empty">Is district ke liye <b>Go</b> dabakar state ke saare places dekh sakte hain.</div>`);
      return;
    }

    const shown = places.slice(0, 10);
    const items = shown.map((p) => {
      const img = p.image
        ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async"
             onerror="this.style.display='none'">`
        : '';
      const emoji = CAT_EMOJI[p.category] || '📍';
      const href = indexLink(stateMeta.slug, p.district, p.id);
      const sub = [p.category || 'Place', p.district, p.best].filter(Boolean).join(' · ');
      return `<a class="wm-place" href="${esc(href)}" data-wm-close>
        <span class="wm-place-thumb">
          <span class="wm-place-emoji" aria-hidden="true">${emoji}</span>${img}
        </span>
        <span class="wm-place-text">
          <strong>${esc(p.name)}</strong>
          <small>${esc(sub)}</small>
        </span>
      </a>`;
    }).join('');

    const more = places.length > shown.length
      ? `<div class="wm-more">+ ${places.length - shown.length} aur places — <b>Go</b> dabayein</div>`
      : '';

    setSide(`<div class="wm-side-head">${backBtnHtml}<h3>${esc(label)}</h3>
      <p>${esc(stateLabel)} · <b>${places.length}</b> ${places.length === 1 ? 'place' : 'places'}</p></div>
      ${matchChips}
      <div class="wm-places">${items}</div>${more}`);
  }

  function clearDistrictSelection() {
    if (ctx.level !== 2) return;
    ctx.sideToken++;
    resetSelectionState();
    clearDistrictHighlight();
    hideTip();
    const stateMeta = ctx.stateMeta;
    if (stateMeta) {
      setGo(indexLink(stateMeta.slug), `Go · ${stateMeta.state}`,
        `${stateMeta.state} ke places kholein`);
      setCrumb(`India › ${stateMeta.state}` +
        (ctx.currentDistricts && ctx.currentDistricts.length ? ` · ${ctx.currentDistricts.length} districts` : ''));
    } else if (ctx.stateName) {
      const label = STATE_ALIASES[ctx.stateName] || ctx.stateName;
      setGo('', 'Go →', 'Is state ka tourism page abhi available nahi hai');
      setCrumb(`India › ${label}`);
    }
    renderStateSide(ctx.stateName, stateMeta, ctx.currentDistricts || []);
  }

  function leaveState() {
    if (ctx.level !== 2) return;
    clearMapLabels();
    if (ctx.districtLayer) ctx.districtLayer.selectAll('*').remove();
    ctx.level = 1;
    ctx.stateName = null;
    ctx.stateMeta = null;
    ctx.currentDistricts = null;
    resetSelectionState();
    setCanvasLevel(1);
    if (ctx.statesFeatures) {
      ctx.levelBounds = featureBounds(ctx.statesFeatures) || sphereBounds();
      drawStates(ctx.statesFeatures);
      zoomTo(ctx.statesFeatures, 400);
      setCrumb(`India · ${ctx.statesFeatures.length} states & UTs`);
    } else {
      setCrumb('India');
    }
    setBack(true, '← World');
    setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
    renderIndiaSide();
    hideTip();
  }

  function leaveCountry() {
    if (ctx.level !== 1) return;
    ctx.level = 0;
    ctx.country = null;
    ctx.stateName = null;
    ctx.stateMeta = null;
    ctx.currentDistricts = null;
    resetSelectionState();
    if (ctx.stateLayer) ctx.stateLayer.selectAll('*').remove();
    clearMapLabels();
    if (ctx.districtLayer) ctx.districtLayer.selectAll('*').remove();
    setCanvasLevel(0);
    ctx.levelBounds = sphereBounds();
    zoomTo(ctx.worldFeatures, 400);
    resetGlobeDoubleTapCycle();
    setBack(false);
    setCrumb('World');
    setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
    renderWorldSide();
    hideTip();
  }

  function goUp() {
    if (ctx.level === 2) leaveState();
    else if (ctx.level === 1) leaveCountry();
  }

  /* ---------------------------------------------------------- pan + zoom */

  function bindDrag() {
    const svgNode = ctx.svg.node();
    const pointers = new Map();
    let pinch = null;
    let lastGlobeTap = null;
    let wheelGesture = { kind: '', last: 0 };
    let wheelIdleTimer = 0;

    function suppressClickSoon() {
      ctx.suppressUntil = performance.now() + 260;
    }

    function releasePointer(id) {
      try { svgNode.releasePointerCapture(id); } catch (err) { /* ignore */ }
    }

    function endWheelGesture() {
      if (ctx.gestureMode !== 'wheel') return;
      ctx.gestureMode = null;
      const el = document.elementFromPoint(ctx.lastClientX, ctx.lastClientY);
      if (!el || !el.closest || !el.closest('.wm-country, .wm-state, .wm-district')) {
        hideTip();
      }
    }

    function noteWheel(event) {
      ctx.lastClientX = event.clientX;
      ctx.lastClientY = event.clientY;
      ctx.gestureMode = 'wheel';
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = setTimeout(endWheelGesture, 150);
    }

    /* Ek wheel gesture (lagataar events) ke liye sirf ek baar decide hota hai
       ki ye pan hai ya zoom — har event par alternate hone se map
       jitter/flicker karta tha. */
    function classifyWheel(event) {
      const now = performance.now();
      const newGesture = !wheelGesture.kind || (now - wheelGesture.last > 220);
      if (event.ctrlKey) {
        wheelGesture.kind = 'zoom';
      } else if (newGesture) {
        const dx = Math.abs(event.deltaX || 0);
        const dy = Math.abs(event.deltaY || 0);
        const looksLikeTrackpad =
          event.deltaMode === 0 && (dx > 0.5 || dy < 40);
        wheelGesture.kind = looksLikeTrackpad ? 'pan' : 'zoom';
      }
      wheelGesture.last = now;
      return wheelGesture.kind;
    }

    function startPinch() {
      const pts = Array.from(pointers.values()).slice(0, 2);
      pinch = {
        ids: pts.map((pt) => pt.id),
        k: ctx.view.k,
        x: ctx.view.x,
        y: ctx.view.y,
        dist: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        moved: false,
        at: performance.now(),
        isTouch: pts.every((pt) => pt.type === 'touch')
      };
      lastGlobeTap = null;
      cancelGlobeTapAction();
      ctx.drag = null;
      ctx.gestureMode = 'pinch';
      cancelZoomAnim();
      svgNode.classList.remove('grabbing');
      suppressClickSoon();
      hideTip();
      pts.forEach((pt) => {
        try { svgNode.setPointerCapture(pt.id); } catch (err) { /* ignore */ }
      });
    }

    function handleGlobeTap(event) {
      if (ctx.level !== 0 || ctx.busy || ctx.animating) return;
      if (event.type !== 'pointerup') return;
      const p = window.d3.pointer(event, svgNode);
      if (!isFinite(p[0]) || !isFinite(p[1])) return;
      const now = performance.now();
      const type = event.pointerType || 'mouse';
      if (lastGlobeTap &&
          type === lastGlobeTap.type &&
          now - lastGlobeTap.time <= GLOBE_DTAP_WINDOW &&
          Math.hypot(event.clientX - lastGlobeTap.cx, event.clientY - lastGlobeTap.cy) <= GLOBE_DTAP_DIST) {
        const forceZoomOut = type === 'mouse' && event.shiftKey;
        lastGlobeTap = null;
        cancelGlobeTapAction();
        suppressClickSoon();
        globeDoubleTapZoom(p[0], p[1], forceZoomOut);
        return;
      }
      lastGlobeTap = {
        time: now,
        cx: event.clientX,
        cy: event.clientY,
        type: type
      };
    }

    function endPointer(event) {
      const id = event.pointerId;
      if (!pointers.has(id)) return;
      pointers.delete(id);
      releasePointer(id);

      if (pinch) {
        if (!pinch.ids.includes(id)) return;
        if (pointers.size >= 2) {
          startPinch();
          return;
        }
        const pinchDone = pinch;
        pinch = null;
        suppressClickSoon();
        if (ctx.level === 0 && pinchDone.isTouch && !pinchDone.moved &&
            event.type === 'pointerup' &&
            performance.now() - pinchDone.at <= 380) {
          // Two-finger tap = fingers ke midpoint ke around zoom out.
          globeDoubleTapZoom(pinchDone.midX, pinchDone.midY, true);
        }
        if (pointers.size === 1) {
          const rem = Array.from(pointers.values())[0];
          ctx.drag = {
            id: rem.id,
            px: rem.x, py: rem.y,
            x: ctx.view.x, y: ctx.view.y,
            moved: true
          };
          ctx.gestureMode = 'drag';
          svgNode.classList.add('grabbing');
          try { svgNode.setPointerCapture(rem.id); } catch (err) { /* ignore */ }
        } else {
          ctx.drag = null;
          ctx.gestureMode = null;
          svgNode.classList.remove('grabbing');
        }
        return;
      }

      if (!ctx.drag || id !== ctx.drag.id) return;
      const dragDone = ctx.drag;
      if (dragDone.moved) {
        suppressClickSoon();
        svgNode.classList.remove('grabbing');
      } else {
        handleGlobeTap(event);
      }
      ctx.drag = null;
      if (ctx.gestureMode === 'drag') ctx.gestureMode = null;
    }

    svgNode.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      ctx.lastClientX = event.clientX;
      ctx.lastClientY = event.clientY;
      /* Stale same-type pointer cleanup — e.g. mouse release browser window
         ke bahar chala gaya ho to uska pointerup page tak nahi pahunchta. */
      if (event.pointerType !== 'touch') {
        let staleRemoved = false;
        Array.from(pointers.entries()).forEach(([id, pt]) => {
          if (pt.type === event.pointerType) { pointers.delete(id); staleRemoved = true; }
        });
        if (staleRemoved) {
          if (pinch && !pinch.ids.some((pid) => pointers.has(pid))) pinch = null;
          if (ctx.drag && !pointers.has(ctx.drag.id)) ctx.drag = null;
          if (!pinch && !ctx.drag) {
            ctx.gestureMode = null;
            svgNode.classList.remove('grabbing');
          }
        }
      }
      if (ctx.level === 0 && lastGlobeTap &&
          (event.pointerType || 'mouse') === lastGlobeTap.type &&
          performance.now() - lastGlobeTap.time <= GLOBE_DTAP_WINDOW &&
          Math.hypot(event.clientX - lastGlobeTap.cx, event.clientY - lastGlobeTap.cy) <= GLOBE_DTAP_DIST) {
        cancelGlobeTapAction();
      }
      const p = window.d3.pointer(event, svgNode);
      pointers.set(event.pointerId, {
        id: event.pointerId,
        type: event.pointerType,
        x: p[0], y: p[1]
      });
      if (pointers.size === 1) {
        ctx.drag = {
          id: event.pointerId,
          px: p[0], py: p[1],
          x: ctx.view.x, y: ctx.view.y,
          moved: false
        };
        ctx.gestureMode = 'drag';
      } else if (pointers.size === 2) {
        startPinch();
      }
    });

    svgNode.addEventListener('pointermove', function (event) {
      ctx.lastClientX = event.clientX;
      ctx.lastClientY = event.clientY;
      const ptr = pointers.get(event.pointerId);
      if (!ptr) return;
      const p = window.d3.pointer(event, svgNode);
      ptr.x = p[0];
      ptr.y = p[1];

      if (pinch && pinch.ids.includes(event.pointerId)) {
        const p1 = pointers.get(pinch.ids[0]);
        const p2 = pointers.get(pinch.ids[1]);
        if (!p1 || !p2) return;
        const dist = Math.max(1, Math.hypot(p1.x - p2.x, p1.y - p2.y));
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const rawScale = dist / pinch.dist;
        if (Math.abs(rawScale - 1) > 0.035 || Math.hypot(midX - pinch.midX, midY - pinch.midY) > 8) {
          pinch.moved = true;
        }
        const scale = Math.pow(rawScale, PINCH_POWER);
        const k = Math.min(K_MAX, Math.max(K_MIN, pinch.k * scale));
        const lx = (pinch.midX - pinch.x) / pinch.k;
        const ly = (pinch.midY - pinch.y) / pinch.k;
        setView(k, midX - lx * k, midY - ly * k);
        resetGlobeDoubleTapCycle();
        suppressClickSoon();
        return;
      }

      if (!ctx.drag || event.pointerId !== ctx.drag.id) return;
      const dx = p[0] - ctx.drag.px;
      const dy = p[1] - ctx.drag.py;
      if (!ctx.drag.moved) {
        if (Math.hypot(dx, dy) < 4) return;
        ctx.drag.moved = true;
        lastGlobeTap = null;
        cancelGlobeTapAction();
        cancelZoomAnim();
        hideTip();
        svgNode.classList.add('grabbing');
        try { svgNode.setPointerCapture(ctx.drag.id); } catch (err) { /* ignore */ }
      }
      setView(ctx.view.k, ctx.drag.x + dx, ctx.drag.y + dy);
    });

    /* pointerup/cancel svg par bhi aur window par bhi — cleanup idempotent
       hai (pointers.has check), isliye double-call safe. Window listener
       svg se bahar jaakar chhodne par bhi state saaf karta hai. */
    svgNode.addEventListener('pointerup', endPointer);
    svgNode.addEventListener('pointercancel', endPointer);
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    svgNode.addEventListener('wheel', function (event) {
      event.preventDefault();
      lastGlobeTap = null;
      cancelGlobeTapAction();
      cancelZoomAnim();
      const kind = classifyWheel(event);
      noteWheel(event);

      if (kind === 'pan') {
        // Trackpad two-finger scroll -> bounded pan (tooltip visible rehta hai).
        const rect = svgNode.getBoundingClientRect();
        const sx = rect.width ? W / rect.width : 1;
        const sy = rect.height ? H / rect.height : 1;
        setView(
          ctx.view.k,
          ctx.view.x - (event.deltaX || 0) * sx,
          ctx.view.y - (event.deltaY || 0) * sy
        );
        return;
      }

      // Mouse wheel / trackpad pinch (ctrl+wheel) -> zoom.
      const p = window.d3.pointer(event, svgNode);
      const baseUnit = event.deltaMode === 1 ? 0.05 : event.deltaMode === 2 ? 1 : 0.0018;
      const unit = event.ctrlKey ? baseUnit * WHEEL_PINCH_BOOST : baseUnit;
      const factor = Math.min(3, Math.max(1 / 3, Math.exp(-event.deltaY * unit)));
      zoomAbout(factor, p[0], p[1]);
      resetGlobeDoubleTapCycle();
    }, { passive: false });

    svgNode.addEventListener('click', function (event) {
      if (clickSuppressed() || ctx.animating) return;
      if (ctx.level > 0) goUp();
      else hideTip();
    });
  }

  /* ---------------------------------------------------------- panel UI */

  function openPanel() {
    if (!ctx.panel) return;
    ctx.open = true;
    ctx.panel.hidden = false;
    if (ctx.btn) {
      ctx.btn.setAttribute('aria-expanded', 'true');
      ctx.btn.classList.add('is-open');
    }
    openMap();
  }

  function closePanel() {
    if (!ctx.panel) return;
    cancelGlobeTapAction();
    ctx.open = false;
    ctx.panel.hidden = true;
    hideTip();
    if (ctx.btn) {
      ctx.btn.setAttribute('aria-expanded', 'false');
      ctx.btn.classList.remove('is-open');
    }
  }

  function resetZoom() {
    if (ctx.level === 0) {
      resetGlobeDoubleTapCycle();
      zoomTo(ctx.worldFeatures, 300);
      return;
    }
    if (ctx.level === 2) {
      if (ctx.selectedFeat) { zoomTo([ctx.selectedFeat], 300); return; }
      if (ctx.currentDistricts && ctx.currentDistricts.length) {
        zoomTo(ctx.currentDistricts, 300);
        return;
      }
      const stateFeat = (ctx.statesFeatures || []).filter(
        (f) => f.properties && f.properties.name === ctx.stateName
      );
      zoomTo(stateFeat.length ? stateFeat : ctx.statesFeatures, 300);
      return;
    }
    zoomTo(ctx.statesFeatures, 300);
  }

  function bindPanel() {
    if (ctx.btn) {
      ctx.btn.addEventListener('click', function (event) {
        event.stopPropagation();
        if (ctx.open) closePanel();
        else openPanel();
      });
    }
    if (ctx.backBtn) {
      ctx.backBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        goUp();
      });
    }
    if (ctx.goBtn) {
      ctx.goBtn.addEventListener('click', function () {
        if (!ctx.goHref) return;
        const target = ctx.goHref;
        closePanel();
        window.location.href = target;
      });
    }
    const zoomIn = document.getElementById('wmZoomIn');
    const zoomOut = document.getElementById('wmZoomOut');
    const zoomReset = document.getElementById('wmZoomReset');
    if (zoomIn) zoomIn.addEventListener('click', () => {
      zoomAboutCenter(1.45);
      resetGlobeDoubleTapCycle();
    });
    if (zoomOut) zoomOut.addEventListener('click', () => {
      zoomAboutCenter(1 / 1.45);
      resetGlobeDoubleTapCycle();
    });
    if (zoomReset) zoomReset.addEventListener('click', resetZoom);

    const side = document.getElementById('wmSide');
    if (side) {
      side.addEventListener('click', function (event) {
        const allBtn = event.target.closest && event.target.closest('[data-wm-all-districts]');
        if (allBtn) {
          event.preventDefault();
          event.stopPropagation();
          clearDistrictSelection();
          return;
        }
        const distBtn = event.target.closest && event.target.closest('[data-wm-district]');
        if (distBtn) {
          event.preventDefault();
          event.stopPropagation();
          const name = distBtn.getAttribute('data-wm-district');
          selectDistrictByName(name);
          return;
        }
        const link = event.target.closest && event.target.closest('a[data-wm-close]');
        if (link) {
          event.stopPropagation();
          closePanel();
        }
      });
    }

    document.addEventListener('click', function (event) {
      if (!ctx.open) return;
      const path = event.composedPath ? event.composedPath() : [];
      if (path.indexOf(ctx.panel) !== -1) return;
      if (event.target.closest && event.target.closest('.site-header')) return;
      closePanel();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && ctx.open) {
        if (ctx.level > 0) goUp();
        else closePanel();
      } else if (ctx.open && !/input|textarea|select/i.test(document.activeElement.tagName || '')) {
        if (event.key === '+' || event.key === '=') {
          event.preventDefault(); zoomAboutCenter(1.45);
          resetGlobeDoubleTapCycle();
        } else if (event.key === '-' || event.key === '_') {
          event.preventDefault(); zoomAboutCenter(1 / 1.45);
          resetGlobeDoubleTapCycle();
        } else if (event.key === '0') {
          event.preventDefault(); resetZoom();
        }
      }
    });
  }

  function init() {
    const { btn, panel } = ensureMarkup();
    if (!btn || !panel) return;
    ctx.btn = btn;
    ctx.panel = panel;
    ctx.canvas = document.getElementById('wmCanvas');
    ctx.tip = document.getElementById('wmTip');
    ctx.tipName = document.getElementById('wmTipName');
    ctx.tipSub = document.getElementById('wmTipSub');
    ctx.crumb = document.getElementById('wmCrumb');
    ctx.backBtn = document.getElementById('wmBack');
    ctx.goBtn = document.getElementById('wmGo');
    ctx.loading = document.getElementById('wmLoading');
    if (ctx.loading) ctx.loading.hidden = true;
    bindPanel();
    setGo(indexHomeLink(), 'Go · India', 'India tourism page kholein');
    setSide(`<div class="wm-side-head"><h3>Bharat Darshan Map</h3>
      <p>Map par <b>India</b> par click karein — phir state → district → places.</p></div>`);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
