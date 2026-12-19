/* ============================================================
   Bharat Darshan — app
   Vanilla JS. Data: tourism/data/*.json (static, no runtime API)
   ============================================================ */
'use strict';

// Reload par browser purana scroll position restore na kare — page hamesha
// upar se khule. Hash (state / filter / deep link) waisa hi rahta hai.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const jumpToTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
jumpToTop();
window.addEventListener('load', jumpToTop);

const CAT_META = {
  Fort:            { color: '#b0562b', emoji: '🏰' },
  Palace:          { color: '#8a5a9e', emoji: '👑' },
  Temple:          { color: '#c98a1b', emoji: '🛕' },
  Lake:            { color: '#2b7fa0', emoji: '🌊' },
  Wildlife:        { color: '#2f7d43', emoji: '🐅' },
  Waterfall:       { color: '#1f8a8a', emoji: '💧' },
  Museum:          { color: '#7a5aa0', emoji: '🏛️' },
  Monument:        { color: '#9a6b3f', emoji: '🗿' },
  Stepwell:        { color: '#7d6a4a', emoji: '🪜' },
  Garden:          { color: '#4c8a3f', emoji: '🌳' },
  'Hill Station':  { color: '#3f7c73', emoji: '⛰️' },
  Cave:            { color: '#6b5b4b', emoji: '🕳️' },
  Dargah:          { color: '#4c7a6b', emoji: '🕌' },
  Desert:          { color: '#c19a3a', emoji: '🏜️' },
  'Heritage Town': { color: '#a35a3a', emoji: '🏘️' },
  Nature:          { color: '#4b8a5a', emoji: '🍃' },
  Festival:        { color: '#c2543f', emoji: '🎉' }
};
const DEFAULT_CAT = { color: '#0d6e6e', emoji: '📍' };

const LANG_LABEL = {
  hi: 'हिंदी', bn: 'বাংলা', ta: 'தமிழ்', te: 'తెలుగు', mr: 'मराठी',
  gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ',
  or: 'ଓଡ଼ିଆ', as: 'অসমীয়া', kok: 'कोंकणी', ne: 'नेपाली',
  mai: 'मैथिली', mni: 'মণিপুরী', sd: 'सिंधी'
};
const ISSUE_URL = 'https://github.com/vikrantzerozero7/mind4/issues/new';

const app = {
  index: null,
  slug: 'rajasthan',
  datasets: {},
  descI18n: null,
  descI18nLoading: null,
  places: [],
  searchPlaces: null,
  searchLoading: null,
  globalFallback: false,
  query: '',
  autoQuery: false,
  category: 'All',
  tag: 'All',
  stateFilter: 'All',
  district: 'All',
  sort: 'recommended',
  view: 'grid',
  userPos: null,
  map: null,
  tiles: null,
  cluster: null,
  initMapDone: false,
  openId: null,
  renderList: [],
  rendered: 0
};

// All India me 5,700+ cards ek saath render karne se page lag karta tha.
// Pehle sirf itne cards, baaki scroll par chupchap chunks me append hote hain.
const GRID_PAGE_SIZE = 60;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const t = (key, vars) => (window.BD_I18N ? window.BD_I18N.t(key, vars) : key);
const tCat = (name) => (window.BD_I18N ? window.BD_I18N.tCat(name) : name);
const tLang = () => (window.BD_I18N ? window.BD_I18N.lang : 'hinglish');
// Static lookup build se aata hai (desc-i18n.json). Hinglish = source copy.
const tPhrase = (kind, value) => {
  const lang = tLang();
  if (!value || lang === 'hinglish' || !app.descI18n) return value;
  return app.descI18n[`${kind}:${value}`]?.[lang] || value;
};
const tTag = (value) => tPhrase('tag', value);
const tHl = (value) => tPhrase('hl', value);
const tSpot = (value) => tPhrase('spot', value);
const tDistrict = (value) => tPhrase('district', value);
const tState = (value) => tPhrase('state', value);
const tName = (place) => {
  const local = tLang() === 'hi' ? (place?.localNames || {}).hi : null;
  return local || tPhrase('name', place?.name) || place?.name || '';
};
const tDesc = (place) => {
  const lang = tLang();
  const translated = lang !== 'hinglish' && app.descI18n && place?.desc
    ? app.descI18n[place.desc]?.[lang] : null;
  return translated || place?.desc || '';
};

/* ------------------------------------------------------------- utils */

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function normalize(text) {
  return String(text || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().replace(/\s+/g, ' ');
}

function compact(text) {
  return normalize(text).replace(/\s+/g, '');
}

/* Short forms, city aliases aur Hinglish category words.
   Exact token par hi chalte hain — "up" se Kapurthala match nahi hota. */
const SEARCH_ALIASES = {
  // states / UTs
  'up': 'uttar pradesh', 'uttarpradesh': 'uttar pradesh',
  'mp': 'madhya pradesh', 'madyapradesh': 'madhya pradesh',
  'ap': 'andhra pradesh', 'ts': 'telangana', 'hp': 'himachal pradesh',
  'uk': 'uttarakhand', 'uttrakhand': 'uttarakhand',
  'jk': 'jammu kashmir', 'jandk': 'jammu kashmir',
  'jammuandkashmir': 'jammu kashmir', 'jammuandkashmirut': 'jammu kashmir',
  'dl': 'delhi', 'dilli': 'delhi', 'nctdelhi': 'delhi',
  'pb': 'punjab', 'hr': 'haryana', 'rj': 'rajasthan', 'gj': 'gujarat',
  'mh': 'maharashtra', 'ka': 'karnataka', 'tn': 'tamil nadu',
  'tamilnadu': 'tamil nadu', 'kl': 'kerala', 'wb': 'west bengal',
  'westbengal': 'west bengal', 'od': 'odisha', 'orissa': 'odisha',
  'br': 'bihar', 'jh': 'jharkhand', 'cg': 'chhattisgarh',
  'chattisgarh': 'chhattisgarh', 'ga': 'goa', 'sk': 'sikkim',
  'ar': 'arunachal pradesh', 'arunachal': 'arunachal pradesh',
  'as': 'assam', 'nl': 'nagaland', 'mn': 'manipur', 'mz': 'mizoram',
  'tr': 'tripura', 'ml': 'meghalaya', 'ld': 'ladakh',
  'an': 'andaman nicobar', 'andaman': 'andaman nicobar',
  'dn': 'dadra nagar haveli', 'dd': 'daman diu', 'py': 'puducherry',
  'pondicherry': 'puducherry', 'ch': 'chandigarh',
  // cities / old names
  'banaras': 'varanasi', 'kashi': 'varanasi', 'bombay': 'mumbai',
  'madras': 'chennai', 'calcutta': 'kolkata', 'bangalore': 'bengaluru',
  'trivandrum': 'thiruvananthapuram',
  // Hinglish category words
  'mandir': 'temple', 'kila': 'fort', 'qila': 'fort', 'jheel': 'lake',
  'taal': 'lake', 'jharna': 'waterfall', 'mahal': 'palace',
  'jungle': 'wildlife', 'van': 'wildlife', 'sangrahalaya': 'museum',
  'baoli': 'stepwell', 'bagh': 'garden', 'udyan': 'garden',
  'pahar': 'hill station', 'gufa': 'cave', 'registan': 'desert'
};

function editDistance(a, b, max) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cur[j] = Math.min(cur[j], prev[j - 2] + 1); // transposition
      }
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function tokenScore(queryToken, fieldToken) {
  if (!queryToken || !fieldToken) return 0;
  if (queryToken === fieldToken) return 4;
  if (fieldToken.startsWith(queryToken)) return queryToken.length >= 3 ? 3 : 1.5;
  if (queryToken.length >= 4) {
    const max = queryToken.length >= 7 ? 2 : 1;
    if (editDistance(queryToken, fieldToken, max) <= max) return max === 2 ? 1.2 : 1.8;
  }
  return 0;
}

function queryVariants(query) {
  const norm = normalize(query);
  if (!norm) return [];
  const whole = compact(norm);
  const raw = [norm.split(' ')];
  if (SEARCH_ALIASES[whole]) raw.push(normalize(SEARCH_ALIASES[whole]).split(' '));

  const seen = new Set();
  const out = [];
  for (const tokens of raw) {
    let combos = [[]];
    for (const token of tokens) {
      const alias = SEARCH_ALIASES[token];
      const options = alias ? [normalize(alias).split(' ')] : [[token]];
      const next = [];
      for (const prefix of combos) {
        for (const option of options) next.push([...prefix, ...option]);
      }
      combos = next;
    }
    for (const combo of combos) {
      const key = combo.join(' ');
      if (key && !seen.has(key)) { seen.add(key); out.push(combo); }
    }
  }
  return out;
}

function searchFields(place) {
  return [
    { weight: 12, values: [place.name, place.wikiTitle, ...Object.values(place.localNames || {})] },
    { weight: 8, values: [place.district] },
    { weight: 6, values: [place.state, (place.stateSlug || '').replace(/-/g, ' ')] },
    { weight: 7, values: [place.category] },
    { weight: 4, values: [...(place.tags || []), ...(place.highlights || [])] },
    { weight: 0, values: [place.desc] }
  ].map((field) => {
    const clean = field.values.filter(Boolean).map(normalize).filter(Boolean);
    return {
      weight: field.weight,
      tokens: clean.flatMap((value) => value.split(' ')),
      compacts: clean.map(compact)
    };
  });
}

function smartScore(place, query) {
  const variants = queryVariants(query);
  if (!variants.length) return 0;
  const fields = searchFields(place);
  const whole = compact(query);
  let compactBonus = 0;
  let best = 0;

  // "tajmahal" / "uttrprdesh" — gap ya typo ke bawajood compact match.
  if (whole.length >= 4) {
    for (const field of fields) {
      if (field.weight < 6) continue; // description/tags me fuzzy match se noise hota hai
      for (const candidate of field.compacts) {
        if (!candidate) continue;
        if (candidate === whole) compactBonus = Math.max(compactBonus, 40);
        else if (candidate.startsWith(whole)) compactBonus = Math.max(compactBonus, 18);
        else if (whole.length >= 6 && candidate[0] === whole[0]) {
          const max = 2;
          const distance = editDistance(whole, candidate, max);
          if (distance <= max) compactBonus = Math.max(compactBonus, 18 - distance * 4);
        }
      }
    }
  }

  for (const tokens of variants) {
    let total = 0;
    let complete = true;
    for (const token of tokens) {
      let tokenBest = 0;
      for (const field of fields) {
        for (const fieldToken of field.tokens) {
          const score = tokenScore(token, fieldToken) * (field.weight / 4);
          if (score > tokenBest) tokenBest = score;
        }
      }
      if (!tokenBest) { complete = false; break; }
      total += tokenBest;
    }
    if (complete) best = Math.max(best, total + compactBonus);
  }
  return Math.max(best, compactBonus);
}

function kmBetween(a, b) {
  if (!a || !b) return null;
  // Coordinates missing/invalid (null/undefined/'' -> Number() 0 ban jata hai,
  // jisse place (0,0) par maan liya jata tha) -> distance unknown = null.
  const raw = [a.lat, a.lon, b.lat, b.lon];
  if (raw.some((v) => v === null || v === undefined || v === '')) return null;
  const lat1 = Number(a.lat);
  const lon1 = Number(a.lon);
  const lat2 = Number(b.lat);
  const lon2 = Number(b.lon);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const la1 = lat1 * Math.PI / 180;
  const la2 = lat2 * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function fmtKm(km) {
  if (km == null) return '';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

let toastTimer = null;
function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function catMeta(category) {
  return CAT_META[category] || DEFAULT_CAT;
}

function photoCredit(item) {
  if (!item || !item.imageCredit) return 'Photo: Wikimedia Commons';
  let out = `Photo: ${esc(item.imageCredit)}`;
  if (item.imageLicense) out += ` · ${esc(item.imageLicense)}`;
  if (item.imagePage) {
    out += ` · <a href="${esc(item.imagePage)}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
  }
  return out;
}

/* ------------------------------------------------------------- theme */

function readTheme() {
  try {
    const saved = localStorage.getItem('bd-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) { /* ignore */ }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('bd-theme', theme); } catch (e) { /* ignore */ }
  const icon = $('#themeIcon');
  if (icon) {
    icon.innerHTML = theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>';
  }
  if (app.map) setTiles();
}

/* ------------------------------------------------------------- data */

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function loadState(slug) {
  if (slug === 'all') {
    renderSkeletons();
    await loadSearchIndex();
    const places = app.searchPlaces || [];
    app.places = places;
    return { state: 'All India', slug: 'all', places };
  }
  if (app.datasets[slug]) {
    app.places = app.datasets[slug].places;
    return app.datasets[slug];
  }
  renderSkeletons();
  let data;
  try {
    // State tab bhi All-India jaisa compact cards file load kare. Full
    // gallery/nearby/links record modal khulne par hydratePlace layega.
    data = await fetchJson(`data/cards/${slug}.json?v=2`);
  } catch (err) {
    // Purane deploy / missing compact file par full state file fallback.
    data = await fetchJson(`data/${slug}.json?v=20`);
    (data.places || []).forEach((p) => { p._fullLoaded = true; });
  }
  if (!Array.isArray(data.places)) data.places = [];
  data.places.forEach((p) => {
    if (!p.stateSlug) p.stateSlug = slug;
    if (!p.state && data.state) p.state = data.state;
  });
  app.datasets[slug] = data;
  app.places = data.places;
  return data;
}

// All-India index compact hai (gallery/nearby/links hata kar). Modal khulne
// par us place ka full state record background me load karke merge karte hain.
function hydratePlace(place) {
  if (!place || place._fullLoaded || !place.stateSlug) return Promise.resolve(place);
  if (place._hydrating) return place._hydrating;
  place._hydrating = fetchJson(`data/${place.stateSlug}.json?v=20`)
    .then((data) => {
      const full = (data.places || []).find((p) => p.id === place.id || p.slug === place.slug);
      if (full) Object.assign(place, full, { _fullLoaded: true });
      else place._fullLoaded = true;
      return place;
    })
    .catch(() => place)
    .finally(() => { place._hydrating = null; });
  return place._hydrating;
}

/* Compact columnar search index (~2.5 MB) ko wapas place objects me decode
   karta hai. Purane object-list format ({ places: [...] }) par bhi kaam karta hai. */
function decodeSearchIndex(data) {
  if (!data) return [];
  if (Array.isArray(data.places)) return data.places;
  const cols = data.cols;
  if (!cols || !Array.isArray(cols.n)) return [];
  const states = data.states || [];
  const districts = data.districts || [];
  const categories = data.categories || [];
  const tags = data.tags || [];
  const bests = data.bests || [];
  const dates = data.dates || [];
  const sources = data.sources || [];
  const highlightsDict = data.highlights || [];
  const langs = data.langs || [];
  const prefixes = data.imgPrefixes || [];
  const ln = data.ln || {};
  const hl = data.hl || {};
  const wt = data.wt || {};
  const ids = data.ids || {};
  const tagListMode = data.tagMode === 'list';
  const total = Number.isFinite(data.total) ? data.total : cols.n.length;
  const decodeImage = (value) => {
    if (!value) return '';
    const bar = value.indexOf('|');
    if (bar > 0) {
      const pi = Number(value.slice(0, bar));
      if (Number.isInteger(pi) && prefixes[pi]) {
        return prefixes[pi] + value.slice(bar + 1);
      }
    }
    return value;
  };
  const out = new Array(total);
  for (let i = 0; i < total; i += 1) {
    const st = states[cols.s[i]] || {};
    const slug = cols.l[i] || '';
    const stateSlug = st.slug || '';
    const name = cols.n[i] || '';
    const localNames = {};
    const lnv = ln[i];
    if (lnv) {
      for (let j = 0; j + 1 < lnv.length; j += 2) {
        if (langs[lnv[j]] !== undefined) localNames[langs[lnv[j]]] = lnv[j + 1];
      }
    }
    let placeTags;
    if (tagListMode) {
      placeTags = (cols.g[i] || []).map((ti) => tags[ti]).filter(Boolean);
    } else {
      const mask = Number(cols.g[i]) || 0;
      placeTags = [];
      for (let ti = 0; ti < tags.length; ti += 1) {
        if (mask & (1 << ti)) placeTags.push(tags[ti]);
      }
    }
    const placeHighlights = (hl[i] || []).map((hi) => highlightsDict[hi]).filter(Boolean);
    const source = (sources[cols.sr[i]] || []).slice();
    const derivedId = stateSlug && slug ? `${stateSlug}-${slug}` : '';
    out[i] = {
      id: Object.prototype.hasOwnProperty.call(ids, i) ? ids[i] : derivedId,
      name,
      slug,
      state: st.state || '',
      stateSlug,
      district: districts[cols.d[i]] || '',
      category: categories[cols.c[i]] || '',
      lat: cols.y[i],
      lon: cols.x[i],
      desc: cols.t[i] || '',
      best: bests[cols.b[i]] || '',
      highlights: placeHighlights,
      localNames,
      image: decodeImage(cols.im[i] || ''),
      wikiTitle: Object.prototype.hasOwnProperty.call(wt, i) ? wt[i] : name,
      source,
      discoveredAt: dates[cols.dt[i]] || '',
      tags: placeTags
    };
  }
  return out;
}

async function loadDescI18n() {
  if (app.descI18n) return app.descI18n;
  if (app.descI18nLoading) return app.descI18nLoading;
  app.descI18nLoading = fetchJson('data/desc-i18n.json?v=20')
    .then((data) => { app.descI18n = data || {}; return app.descI18n; })
    .catch(() => null)
    .finally(() => { app.descI18nLoading = null; });
  return app.descI18nLoading;
}

// All-India index par pehli All-India render/search par load hota hai.
async function loadSearchIndex() {
  if (app.searchPlaces) return;
  if (app.searchLoading) return app.searchLoading;
  app.searchLoading = fetchJson(`data/search-index.json?v=24`)
    .then((data) => { app.searchPlaces = decodeSearchIndex(data); })
    .catch(() => { app.searchPlaces = []; })
    .finally(() => { app.searchLoading = null; });
  return app.searchLoading;
}

function findPlace(id) {
  return app.places.find((p) => p.id === id)
    || (app.searchPlaces || []).find((p) => p.id === id)
    || null;
}

/* ------------------------------------------------------------- boot */

function placeIsNew(place) {
  if (!place || !place.discoveredAt) return false;
  const added = Date.parse(place.discoveredAt);
  if (!Number.isFinite(added)) return false;
  return Date.now() - added < 90 * 24 * 60 * 60 * 1000;
}

function placeIsAuto(place) {
  return Array.isArray(place?.source) && place.source.includes('wikidata-auto');
}

/* Category tab click par search box me active state(category) query dikhti
   hai - jaise "goa(monument)". All India par sirf category naam. Search ka
   baaki scoring/filtering waisa hi kaam karta hai. */
function categorySearchQuery(category) {
  if (!category || category === 'All') return '';
  const cat = String(category).trim().toLowerCase();
  if (app.slug !== 'all') {
    const meta = (app.index?.states || []).find((s) => s.slug === app.slug);
    const stateName = String(meta?.state || app.slug || '').replace(/-/g, ' ').trim().toLowerCase();
    if (stateName) return `${stateName}(${cat})`;
  }
  return cat;
}

function categoryHeadingText() {
  if (app.category === 'All') return '';
  const cat = String(app.category).trim().toLowerCase();
  if (app.slug !== 'all') {
    const meta = (app.index?.states || []).find((s) => s.slug === app.slug);
    const stateName = String(meta?.state || app.slug || '').replace(/-/g, ' ').trim();
    if (stateName) return `${stateName}(${cat})`;
  }
  return String(app.category).trim();
}

function clearAutoQuery() {
  if (!app.autoQuery) return;
  app.query = '';
  app.autoQuery = false;
  const input = $('#searchInput');
  if (input) input.value = '';
}


/* Scroll push + fade:
   Page ka layout bilkul normal hai — koi sticky/overlay nahi, isliye cards
   ka content upar ki UI ko dhakke se upar dhakel deta hai. Har upar wala
   section jab sticky header (65px) ke neeche se nikalta hai, tab hi dhire-
   dhire fade hota hai (--fadeTop : 1 -> 0.15). Sirf opacity badalti hai —
   na height, na display, na koi element hataaya. Scroll wapas = 100%. */
function setupScrollCover() {
  const sections = [$('#topShell'), $('#stateBar'), $('#filterShell')].filter(Boolean);
  if (!sections.length) return;
  const HEADER = 65;

  let queued = false;
  const update = () => {
    queued = false;
    if (window.innerWidth <= 860) {
      sections.forEach((el) => { el.style.opacity = ''; });
      return;
    }
    // Har section apna fade khud karta hai: jab tak section ka bottom header
    // ke neeche hai tab tak opacity 1; jaise hi upar nikalne lagta hai,
    // utna hi dhire-dhire fade. Layout normal flow me hai — cards upar ki
    // UI ko dhakke se upar dhakel dete hain, overlay nahi.
    sections.forEach((el) => {
      const r = el.getBoundingClientRect();
      const remain = (r.bottom - HEADER) / Math.max(1, r.height);
      const opacity = Math.min(1, Math.max(0, remain / 0.8));
      el.style.opacity = opacity.toFixed(3);
    });
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

function isPageReload() {
  try {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type) return nav.type === 'reload';
    return performance.navigation && performance.navigation.type === 1;
  } catch (err) {
    return false;
  }
}

async function boot() {
  applyTheme(readTheme());

  // Reload par page reset: purani search/filter/state (hash) ko ignore karo.
  // Naya deep link / map Go / state page navigation normal load hote hain,
  // unme hash apply hota rahega.
  const reloaded = isPageReload();
  if (reloaded && location.hash) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
  }
  const hash = new URLSearchParams(reloaded ? '' : location.hash.slice(1));

  try {
    app.index = await fetchJson('data/index.json');
  } catch (err) {
    showFatal();
    return;
  }

  // Description translations sirf non-Hinglish language me chahiye; default
  // Hinglish par 5+ MB ki file load nahi hoti (switch par lazy aati hai).
  if (tLang() !== 'hinglish') await loadDescI18n();

  const totalDistricts = new Set();
  app.index.states.forEach((s) => s.districts.forEach((d) => totalDistricts.add(s.slug + d)));
  $('#statPlaces').textContent = app.index.total;
  $('#statDistricts').textContent = totalDistricts.size;
  $('#statStates').textContent = app.index.states.length;

  const wanted = hash.get('s');
  const validWanted = wanted === 'all' || app.index.states.some((s) => s.slug === wanted);
  // Default page = All India (state tabs me All India sabse pehle, A&N uske baad).
  app.slug = validWanted ? wanted : 'all';

  const hashQuery = hash.get('q') || '';
  app.query = hashQuery;
  app.category = hash.get('c') || 'All';
  app.tag = hash.get('t') || 'All';
  app.district = hash.get('d') || 'All';
  app.view = hash.get('v') === 'map' ? 'map' : 'grid';
  app.stateFilter = app.slug === 'all' ? 'All' : app.slug;

  // Category deep link (#s=goa&c=Monument) par bhi search box state(category)
  // dikhaye. User ka manually typed query ho to usko chhedna nahi.
  app.autoQuery = false;
  if (app.category !== 'All') {
    const auto = categorySearchQuery(app.category);
    if (auto && (!hashQuery.trim() || hashQuery.trim().toLowerCase() === auto.toLowerCase())) {
      app.query = auto;
      app.autoQuery = true;
    }
  }

  const input = $('#searchInput');
  if (input) input.value = app.query;
  $('#sortSelect').value = app.sort;

  renderStateTabs();
  buildStateFilterOptions();

  // State tab par auto category query ke liye poora all-India index load
  // karne ki zaroorat nahi - state ke compact cards hi kaafi hain.
  if (app.query.trim() && (app.slug === 'all' || !app.autoQuery)) await loadSearchIndex();

  try {
    await loadState(app.slug);
  } catch (err) {
    showFatal();
    return;
  }

  buildChips();
  buildTagChips();
  buildDistricts();
  setView(app.view, false);
  render();

  const deepId = hash.get('id');
  if (deepId) {
    const place = findPlace(deepId) || app.places.find((p) => p.slug === deepId);
    if (place) openModal(place, false);
  }

  bindEvents();
  bindStateSwipe();
  setupScrollCover();
  syncUrl();
}

function showFatal() {
  const grid = $('#grid');
  const isFile = location.protocol === 'file:';
  grid.innerHTML = `
    <div class="empty-state">
      <div class="big">🚧</div>
      <h3>${t('fatalTitle')}</h3>
      <p>${isFile
        ? t('fatalFile')
        : t('fatalGeneric')}</p>
    </div>`;
  $('#resultsTitle').textContent = t('error');
}

/* ------------------------------------------------------------- header UI */

function renderStateTabs() {
  const wrap = $('#stateTabs');
  wrap.innerHTML = [
    `<button type="button" data-slug="all" aria-pressed="${app.slug === 'all'}">All India</button>`,
    ...app.index.states.map((s) => `
      <button type="button" data-slug="${esc(s.slug)}" aria-pressed="${s.slug === app.slug}">
        ${esc(shortState(s.state))}
      </button>`),
  ].join('');
  scrollActiveStateTab();
}

function scrollActiveStateTab() {
  const wrap = $('#stateTabs');
  if (!wrap) return;
  const active = wrap.querySelector('button[aria-pressed="true"]');
  if (!active) return;
  requestAnimationFrame(() => {
    if (!wrap.clientWidth) return;
    const wrapRect = wrap.getBoundingClientRect();
    const btnRect = active.getBoundingClientRect();
    const target = wrap.scrollLeft + (btnRect.left - wrapRect.left)
      - (wrap.clientWidth - btnRect.width) / 2;
    if (typeof wrap.scrollTo === 'function') {
      wrap.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    } else {
      wrap.scrollLeft = Math.max(0, target);
    }
  });
}

function buildStateFilterOptions() {
  const select = $('#stateSelect');
  if (!select || !app.index) return;
  const current = app.stateFilter || 'All';
  select.innerHTML = [
    `<option value="All"${current === 'All' ? ' selected' : ''}>All states</option>`,
    ...app.index.states.map((s) => `
      <option value="${esc(s.slug)}"${s.slug === current ? ' selected' : ''}>
        ${esc(tState(s.state))}${s.kind === 'UT' ? ' (UT)' : ''} · ${s.count || 0}
      </option>`),
  ].join('');
  select.value = current;
}

function shortState(name) {
  const short = {
    'Andhra Pradesh': 'AP',
    'Arunachal Pradesh': 'Arunachal',
    'Himachal Pradesh': 'HP',
    'Madhya Pradesh': 'MP',
    'Tamil Nadu': 'TN',
    'Uttar Pradesh': 'UP',
    'West Bengal': 'WB',
    'Jammu and Kashmir': 'J&K',
    'Andaman and Nicobar Islands': 'A&N',
    'Dadra and Nagar Haveli and Daman and Diu': 'DNH · DD',
  };
  return short[name] || name;
}

async function switchState(slug, scroll = true) {
  if (!slug || slug === app.slug) return;
  if (slug !== 'all' && !app.index.states.some((s) => s.slug === slug)) return;
  app.slug = slug;
  app.stateFilter = slug === 'all' ? 'All' : slug;
  app.district = 'All';
  renderStateTabs();
  buildStateFilterOptions();
  try {
    await loadState(slug);
  } catch (err) {
    showFatal();
    return;
  }
  // Filters ko auto reset/fallback mat karo: agar naye state me selected
  // category/tag ke places nahi hain to empty state + reset filter dikhega.
  if (app.autoQuery && app.category !== 'All') {
    app.query = categorySearchQuery(app.category);
    const input = $('#searchInput');
    if (input) input.value = app.query;
  }
  buildChips();
  buildTagChips();
  buildDistricts();
  render();
  if (scroll) $('#resultsTitle').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* State tabs strip screen par dikh rahi ho tabhi left/right swipe se
   agla/pichhla state khule. Swipe page ke kisi bhi hisse par ho sakta hai
   (inputs, chips, modal, map aur gallery ko chhod kar). */
function isStateBarVisible() {
  const bar = $('#stateBar');
  if (!bar) return false;
  const r = bar.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (r.width <= 0 || r.height <= 0) return false;
  const visibleTop = Math.max(r.top, 66);
  const visibleBottom = Math.min(r.bottom, vh);
  if (visibleBottom - visibleTop < Math.min(28, r.height * 0.5)) return false;
  const cs = getComputedStyle(bar);
  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  const opacity = Number(cs.opacity);
  if (Number.isFinite(opacity) && opacity < 0.2) return false;
  return true;
}

function swipeState(dir) {
  if (!app.index) return;
  const slugs = ['all', ...app.index.states.map((s) => s.slug)];
  const idx = slugs.indexOf(app.slug);
  if (idx < 0) return;
  const next = slugs[idx + dir];
  if (!next) return;
  switchState(next, false);
}

function bindStateSwipe() {
  let touch = null;
  const ignored = (el) => !!(el && el.closest(
    'input, textarea, select, [contenteditable="true"], .modal, .gallery-strip, .leaflet-container, #categoryChips, #tagChips'
  ));

  window.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || ignored(e.target) || $('#modal')?.classList.contains('open')) {
      touch = null;
      return;
    }
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, time: Date.now(), horizontal: false };
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!touch || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    if (!touch.horizontal) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.3) { touch = null; return; }
      if (!isStateBarVisible()) { touch = null; return; }
      touch.horizontal = true;
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) { touch = null; return; }
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    const elapsed = Date.now() - touch.time;
    const horizontal = touch.horizontal;
    touch = null;
    if (!horizontal) return;
    if (Math.abs(dx) < 64 || Math.abs(dx) <= Math.abs(dy) * 1.5 || elapsed > 1200) return;
    if (!isStateBarVisible()) return;
    swipeState(dx < 0 ? 1 : -1);
  }, { passive: true });

  window.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
}

function buildChips() {
  const counts = {};
  app.places.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
  const cats = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  if (app.category !== 'All' && !cats.includes(app.category)) {
    cats.push(app.category);
    counts[app.category] = 0;
  }

  const html = [`<button class="chip" type="button" data-cat="All" aria-pressed="${app.category === 'All'}">${t('allPlaces')} <span class="n">${app.places.length}</span></button>`];
  cats.forEach((cat) => {
    html.push(`<button class="chip" type="button" data-cat="${esc(cat)}" aria-pressed="${app.category === cat}">
      ${catMeta(cat).emoji} ${esc(tCat(cat))} <span class="n">${counts[cat]}</span>
    </button>`);
  });
  $('#categoryChips').innerHTML = html.join('');
}

function buildTagChips() {
  const wrap = $('#tagChips');
  if (!wrap) return;
  const counts = {};
  app.places.forEach((p) => (p.tags || []).forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  if (app.tag !== 'All' && !tags.includes(app.tag)) {
    tags.push(app.tag);
    counts[app.tag] = 0;
  }
  if (!tags.length) { wrap.innerHTML = `<span class="mini">${t('noTags')}</span>`; return; }
  wrap.innerHTML = tags.map((t) => `
    <button class="tag-chip" type="button" data-tag="${esc(t)}" aria-pressed="${app.tag === t}">
      ${esc(tTag(t))} <span class="n">${counts[t] || 0}</span>
    </button>`).join('');
}

function buildDistricts() {
  const select = $('#districtSelect');
  if (!select) return;
  const states = app.index?.states || [];
  let districts = [];
  if (app.stateFilter !== 'All') {
    const meta = states.find((s) => s.slug === app.stateFilter);
    districts = (meta?.districts || []).slice();
  } else {
    const set = new Set();
    states.forEach((s) => (s.districts || []).forEach((d) => set.add(d)));
    districts = Array.from(set);
  }
  districts = Array.from(new Set(districts)).sort((a, b) => a.localeCompare(b));
  if (app.district !== 'All' && !districts.includes(app.district)) app.district = 'All';

  select.innerHTML = [
    `<option value="All">${t('allDistricts')}</option>`,
    ...districts.map((d) => `<option value="${esc(d)}">${esc(tDistrict(d))}</option>`)
  ].join('');
  select.value = app.district;
}

/* ------------------------------------------------------------- filtering */

function getFiltered() {
  const query = app.query.trim();
  const hasQuery = !!query;
  const passLocation = (p) => {
    if (app.stateFilter !== 'All' && p.stateSlug !== app.stateFilter) return false;
    if (app.district !== 'All' && p.district !== app.district) return false;
    return true;
  };
  const passFacets = (p) => {
    if (app.category !== 'All' && p.category !== app.category) return false;
    if (app.tag !== 'All' && !(p.tags || []).includes(app.tag)) return false;
    return true;
  };

  let scored = [];
  if (hasQuery) {
    // Normal search = complete all-India search (search index), filter panel
    // ke state/district se narrow hota hai. Index load hone tak current
    // state ke places par temporary search.
    const source = app.searchPlaces || app.places;
    for (const p of source) {
      if (!passLocation(p) || !passFacets(p)) continue;
      const score = smartScore(p, query);
      if (!score) continue;
      scored.push({ place: p, score });
    }
  } else {
    for (const p of app.places) {
      if (!passLocation(p) || !passFacets(p)) continue;
      scored.push({ place: p, score: 0 });
    }
  }
  app.globalFallback = false;

  let list = scored.map((item) => item.place);
  if (hasQuery && app.sort === 'recommended') {
    const scoreOf = new Map(scored.map((item) => [item.place.id, item.score]));
    list = list.slice().sort((a, b) =>
      (scoreOf.get(b.id) || 0) - (scoreOf.get(a.id) || 0) || a.name.localeCompare(b.name));
  } else if (app.sort === 'az') {
    list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
  } else if (app.sort === 'district') {
    list = list.slice().sort((a, b) => a.district.localeCompare(b.district) || a.name.localeCompare(b.name));
  } else if ((app.sort === 'nearest' || app.sort === 'farthest') && app.userPos) {
    const dir = app.sort === 'farthest' ? -1 : 1;
    list = list.slice().sort((a, b) => {
      const da = kmBetween(app.userPos, a);
      const db = kmBetween(app.userPos, b);
      if (da == null && db == null) return 0;
      if (da == null) return 1;
      if (db == null) return -1;
      return dir * (da - db);
    });
  }
  return list;
}

/* ------------------------------------------------------------- render */

function renderSkeletons() {
  const grid = $('#grid');
  grid.innerHTML = Array.from({ length: 8 }).map(() => `
    <div class="skeleton">
      <div class="sk-img"></div>
      <div class="sk-line"></div>
      <div class="sk-line w60"></div>
    </div>`).join('');
}

function render() {
  const list = getFiltered();
  const stateMeta = app.index.states.find((s) => s.slug === app.slug) || { state: '' };
  const hasQuery = !!app.query.trim();

  const queryText = app.query.trim();
  // Category tab se aayi query (goa(monument)) ka heading seedha
  // "Goa(monument)" dikhta hai. "Search results for ..." sirf tab jab user
  // khud koi keyword type kare.
  const autoHeading = hasQuery && app.autoQuery && app.category !== 'All'
    ? categoryHeadingText()
    : '';
  $('#resultsTitle').textContent = hasQuery
    ? (autoHeading || `Search results for ${queryText}`)
    : (app.slug === 'all' ? 'All India' : tState(stateMeta.state));
  $('#resultsCount').innerHTML = `<b>${list.length}</b> ${list.length === 1 ? t('place') : t('places')}`;

  const dot = $('#filterActiveDot');
  if (dot) dot.hidden = !(app.stateFilter !== 'All' || app.district !== 'All');

  if (app.view === 'map') {
    $('#grid').style.display = 'none';
    const sentinel = $('#gridSentinel');
    if (sentinel) sentinel.hidden = true;
    renderMap(list);
  } else {
    $('#mapShell').classList.remove('is-active');
    $('#grid').style.display = '';
    renderGrid(list);
  }
  syncUrl();
}

/* Card image retry: mobile par Wikimedia kabhi kabhi transient fail hota hai
   (429 / network drop). Ek baar alternate host, phir cache-bust retry - tab hi hide. */
function imgRetry(el) {
  const tries = Number(el.dataset.retry || 0);
  const src = el.getAttribute('src') || '';
  if (tries < 1 && src.indexOf('://thumb.wikimedia.org/') !== -1) {
    el.dataset.retry = '1';
    el.src = src.replace('://thumb.wikimedia.org/', '://upload.wikimedia.org/');
    return;
  }
  if (tries < 2) {
    el.dataset.retry = '2';
    el.src = src + (src.indexOf('?') === -1 ? '?' : '&') + 'bdretry=' + Date.now();
    return;
  }
  el.style.display = 'none';
}

function cardHtml(place, index) {
  const meta = catMeta(place.category);
  // Distance sirf Nearest/Farthest sort active hone par dikhe. Doosre sort
  // (Recommended / A-Z / District wise) par distance mention nahi aana chahiye.
  const showDistance = !!app.userPos && (app.sort === 'nearest' || app.sort === 'farthest');
  const dist = showDistance ? kmBetween(app.userPos, place) : null;
  const img = place.image
    ? `<img src="${esc(place.image)}" alt="${esc(tName(place))}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async"
         onerror="imgRetry(this)">`
    : '';
  return `
    <article class="card" data-id="${esc(place.id)}">
      <div class="card-media" style="background:linear-gradient(140deg, ${meta.color}, #0a3d40)">
        <div class="media-fallback" aria-hidden="true">${meta.emoji}</div>
        ${img}
        <span class="badge-cat">${esc(tCat(place.category))}</span>
        <span class="dist-tag">📍 ${esc(tDistrict(place.district))}${(app.stateFilter === 'All' && app.query.trim()) && place.state ? `, ${esc(tState(place.state))}` : ''}</span>
      </div>
      <div class="card-body">
        <h3>${esc(tName(place))}${placeIsNew(place) ? ` <span class="new-pill" aria-hidden="true">${t('naya')}</span>` : ''}</h3>
        <p>${esc(tDesc(place))}</p>
        <div class="card-foot">
          <span class="best">🗓 ${esc(place.best || '—')}</span>
          <span class="foot-right">
            ${showDistance ? (dist != null
              ? `<span class="distance-pill" title="Straight-line (crow-fly) distance">${fmtKm(dist)}</span>`
              : `<span class="distance-pill distance-unknown" title="Is place ke coordinates nahi hain — map me search karke location dekhein">Distance undefined · map me search karein</span>`) : ''}
            <button class="details-link" type="button" data-open="${esc(place.id)}">${t('details')}</button>
          </span>
        </div>
      </div>
    </article>`;
}

function ensureGridSentinel() {
  let sentinel = $('#gridSentinel');
  if (sentinel) return sentinel;
  const grid = $('#grid');
  if (!grid || !grid.parentNode) return null;
  sentinel = document.createElement('div');
  sentinel.id = 'gridSentinel';
  sentinel.className = 'grid-sentinel';
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.hidden = true;
  grid.insertAdjacentElement('afterend', sentinel);
  return sentinel;
}

function updateGridSentinel() {
  const sentinel = ensureGridSentinel();
  if (!sentinel) return;
  const total = (app.renderList || []).length;
  sentinel.hidden = app.rendered >= total;
}

function appendGridCards(count = GRID_PAGE_SIZE) {
  const grid = $('#grid');
  const list = app.renderList || [];
  const start = app.rendered;
  const end = Math.min(list.length, start + count);
  if (!grid || start >= end) return 0;
  const html = list.slice(start, end).map((p, i) => cardHtml(p, start + i)).join('');
  grid.insertAdjacentHTML('beforeend', html);
  app.rendered = end;
  updateGridSentinel();
  return end - start;
}

/* Koi "Aur places dikhayein" button nahi: sentinel paas aate hi next chunk
   chupchap append hota hai, isliye DOM/scroll halka rehta hai. */
function maybeLoadMore() {
  if (app.view !== 'grid') return;
  const sentinel = $('#gridSentinel');
  if (!sentinel || sentinel.hidden) return;
  const rect = sentinel.getBoundingClientRect();
  if (rect.top < window.innerHeight + 700) {
    if (appendGridCards()) requestAnimationFrame(maybeLoadMore);
  }
}

function renderGrid(list) {
  const grid = $('#grid');
  app.renderList = list;
  app.rendered = 0;
  if (!list.length) {
    grid.innerHTML = emptyHtml();
    updateGridSentinel();
    return;
  }
  grid.innerHTML = '';
  updateGridSentinel();
  appendGridCards();
  // Chhote viewport par sentinel pehle hi paas ho sakta hai; next frame check.
  requestAnimationFrame(maybeLoadMore);
}

function emptyHtml() {
  return `
    <div class="empty-state">
      <div class="big">🧭</div>
      <h3>${t('emptyTitle')}</h3>
      <p>${t('emptyDesc')}</p>
      <button class="btn" type="button" data-reset>${t('resetFilters')}</button>
    </div>`;
}

function resetFilters() {
  app.query = '';
  app.autoQuery = false;
  app.category = 'All';
  app.tag = 'All';
  app.district = 'All';
  $('#searchInput').value = '';
  buildChips();
  buildTagChips();
  buildDistricts();
  render();
}

/* ------------------------------------------------------------- map */

function setTiles() {
  if (!app.map) return;
  if (app.tiles) app.map.removeLayer(app.tiles);
  const dark = document.documentElement.dataset.theme === 'dark';
  const url = dark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
  app.tiles = L.tileLayer(url, {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(app.map);
}

function ensureMap() {
  if (app.initMapDone || typeof L === 'undefined') return;
  app.map = L.map('map', { scrollWheelZoom: false, zoomControl: true }).setView(
    (app.index.states.find((s) => s.slug === app.slug) || {}).center || [23.5, 79], 6
  );
  setTiles();
  app.cluster = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 46,
    disableClusteringAtZoom: 9
  }).addTo(app.map);
  app.map.on('click', () => app.map.scrollWheelZoom.enable());
  app.map.on('mouseout', () => app.map.scrollWheelZoom.disable());
  app.initMapDone = true;
}

function pinIcon(category) {
  const { color } = catMeta(category);
  return L.divIcon({
    className: '',
    html: `<span class="pin" style="background:${color}"></span>`,
    iconSize: [15, 15],
    iconAnchor: [7, 7],
    popupAnchor: [0, -9]
  });
}

function renderMap(list) {
  ensureMap();
  if (!app.map) return;
  $('#mapShell').classList.add('is-active');
  $('#grid').style.display = 'none';

  if (app.map._container) app.map.invalidateSize();

  app.cluster.clearLayers();
  const points = [];
  list.filter((p) => p.lat && p.lon).forEach((p) => {
    const meta = catMeta(p.category);
    const img = p.image
      ? `<img src="${esc(p.image)}" alt="" loading="lazy" onerror="this.remove()">`
      : '';
    const marker = L.marker([p.lat, p.lon], { icon: pinIcon(p.category), title: tName(p) });
    marker.bindPopup(`
      <div class="pop-card" style="border-top:3px solid ${meta.color};padding-top:6px">
        ${img}
        <h4>${esc(tName(p))}</h4>
        <p>${esc(tCat(p.category))} · ${esc(tDistrict(p.district))}</p>
        <a href="#" data-open="${esc(p.id)}">${t('mapDetails')}</a>
      </div>`);
    app.cluster.addLayer(marker);
    points.push([p.lat, p.lon]);
  });

  if (points.length) {
    const bounds = L.latLngBounds(points);
    if (points.length === 1) app.map.setView(points[0], 11);
    else app.map.fitBounds(bounds.pad(0.12), { maxZoom: 9 });
  }

  const legendCats = Object.keys(CAT_META).filter((c) => list.some((p) => p.category === c));
  $('#mapLegend').innerHTML = legendCats.map((c) =>
    `<span><i class="dot" style="background:${CAT_META[c].color}"></i>${esc(tCat(c))}</span>`).join('');
}

/* ------------------------------------------------------------- modal */

function openModal(place, updateHash = true) {
  const meta = catMeta(place.category);

  // main photo + extra Commons photos (sab reusable-license)
  const photos = [];
  if (place.image) {
    photos.push({
      image: place.image, imageCredit: place.imageCredit,
      imageLicense: place.imageLicense, imagePage: place.imagePage
    });
  }
  (place.gallery || []).forEach((g) => { if (g && g.image) photos.push(g); });
  const galleryStrip = photos.length > 1 ? `
    <span class="media-count">📷 ${photos.length} ${t('photos')}</span>
    <div class="gallery-strip" role="group" aria-label="Photos">
      ${photos.map((p, i) => `
        <button type="button" data-gallery="${i}" aria-pressed="${i === 0}" aria-label="${t('photoN', { n: i + 1 })}">
          <img src="${esc(p.image)}" alt="" loading="lazy" onerror="this.remove()">
        </button>`).join('')}
    </div>` : '';

  $('#modalMedia').innerHTML = `
    <div class="media-fallback" style="background:linear-gradient(140deg, ${meta.color}, #0a3d40)" aria-hidden="true">${meta.emoji}</div>
    ${photos.length ? `<img id="modalHeroImg" src="${esc(photos[0].image)}" alt="${esc(tName(place))}" onerror="imgRetry(this)">` : ''}
    <button class="modal-close" type="button" data-close aria-label="${t('close')}">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
    ${galleryStrip}`;

  // local-language names (Wikidata labels)
  const locals = Object.entries(place.localNames || {})
    .filter(([lang, value]) => value && value !== place.name)
    .slice(0, 2)
    .map(([lang, value]) => `${LANG_LABEL[lang] || lang}: <b>${esc(value)}</b>`);
  const localRow = locals.length
    ? `<p class="local-name">${t('localName')} ${locals.join(' · ')}</p>` : '';

  const tags = (place.tags || []).slice(0, 6);
  const tagRow = tags.length ? `
    <div class="modal-section">
      <h3>${t('tags')}</h3>
      <ul class="tag-list">${tags.map((tag) => `<li>${esc(tTag(tag))}</li>`).join('')}</ul>
    </div>` : '';

  const links = (place.links && place.links.length)
    ? place.links
    : [
        ...(place.wikipedia ? [{ label: 'Wikipedia', url: place.wikipedia }] : []),
        { label: t('issueReport'), url: ISSUE_URL },
      ];
  const linkRow = `
    <details class="more-links">
      <summary>${t('officialLinks')}</summary>
      <div class="link-row">${links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>
    </details>`;

  const subSpots = (place.nearbySpots || []).map((s) => `
    <li class="nearby-item">
      <span class="ni-main">
        ${s.wikiUrl
          ? `<a href="${esc(s.wikiUrl)}" target="_blank" rel="noopener">${esc(tSpot(s.name))}</a>`
          : `<b>${esc(tSpot(s.name))}</b>`}
        <span class="ni-meta">${esc(s.category ? tCat(s.category) : t('spot'))}${s.distanceKm != null ? ` · ${esc(s.distanceKm)} km` : ''}</span>
      </span>
      <span class="ni-tag">${t('sameDestination')}</span>
    </li>`);

  const nearPlaces = (place.nearby || []).map((n) => `
    <li class="nearby-item">
      <button class="ni-open" type="button" data-open="${esc(n.id)}">
        <span class="ni-main">
          <b>${esc(tName(n))}</b>
          <span class="ni-meta">${catMeta(n.category).emoji} ${esc(tCat(n.category))} · ${esc(tDistrict(n.district))}</span>
        </span>
        <span class="ni-tag">${esc(n.distanceKm)} km</span>
      </button>
    </li>`);

  $('#modalContent').innerHTML = `
    <div class="modal-kicker">
      <span class="pill brand">${meta.emoji} ${esc(tCat(place.category))}</span>
      <span class="pill">${esc(tState(place.state))}</span>
      ${placeIsAuto(place) ? `<span class="pill auto">${t('autoDiscovered')}</span>` : ''}
    </div>
    <h2 id="modalTitle">${esc(tName(place))}</h2>
    <p class="meta">📍 ${esc(tDistrict(place.district))} ${t('districtWord')} · ${esc(tState(place.state))}</p>
    ${localRow}
    <p class="desc">${esc(tDesc(place))}</p>
    ${placeIsAuto(place) ? `<p class="auto-note">${t('autoNote', { date: place.discoveredAt ? ` (${esc(place.discoveredAt)})` : '' })}</p>` : ''}
    ${tagRow}
    ${place.highlights && place.highlights.length ? `
      <div class="modal-section">
        <h3>${t('highlights')}</h3>
        <ul class="hl-list">${place.highlights.map((h) => `<li>${esc(tHl(h))}</li>`).join('')}</ul>
      </div>` : ''}
    ${(subSpots.length || nearPlaces.length) ? `
      <div class="modal-section">
        <h3>${t('nearbySpots')}</h3>
        <ul class="nearby-list">${subSpots.join('')}${nearPlaces.join('')}</ul>
      </div>` : ''}
    <div class="modal-section">
      <h3>${t('bestTime')}</h3>
      <div class="best-row">🗓 <b>${esc(place.best || t('salBhar'))}</b></div>
    </div>
    <div class="modal-actions">
      <a class="btn btn-solid" href="${dirUrl(place)}" target="_blank" rel="noopener">${t('directions')}</a>
      <a class="btn btn-outline" href="${esc(place.wikipedia)}" target="_blank" rel="noopener">${t('wikipedia')}</a>
      <button class="btn btn-outline" type="button" data-share="${esc(place.id)}">${t('share')}</button>
    </div>
    ${linkRow}
    <p class="credit" id="modalCredit">${photoCredit(photos[0])}</p>`;

  const modal = $('#modal');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const modalContent = $('#modalContent');
  if (modalContent) modalContent.scrollTop = 0;
  app.openId = place.id;
  app.modalPhotos = photos;
  $('.modal-close', modal)?.focus();

  if (updateHash) syncUrl(place.id);

  // Compact all-India record se khula modal: full state record load karke
  // gallery/nearby/links complete karo (ek hi baar).
  if (!place._fullLoaded && place.stateSlug) {
    hydratePlace(place).then(() => {
      if (app.openId === place.id && $('#modal').classList.contains('open')) openModal(place, false);
    });
  }
}

function closeModal() {
  const modal = $('#modal');
  if (!modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  app.openId = null;
  syncUrl();
}

function dirUrl(place) {
  if (place.lat && place.lon) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + ' ' + place.district + ' ' + place.state)}`;
}

async function sharePlace(id) {
  const place = findPlace(id);
  if (!place) return;
  const url = `${location.origin}${location.pathname}#s=${place.stateSlug || app.slug}&id=${place.id}`;
  const data = { title: place.name, text: `${place.name} — ${place.district}, ${place.state}`, url };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
  } catch (e) { /* user cancelled */ }
  try {
    await navigator.clipboard.writeText(url);
    toast(t('linkCopied'));
  } catch (e) {
    toast(t('linkPrefix') + url);
  }
}

/* ------------------------------------------------------------- view */

function setView(view, rerender = true) {
  app.view = view === 'map' ? 'map' : 'grid';
  $('#viewGrid').setAttribute('aria-pressed', String(app.view === 'grid'));
  $('#viewMap').setAttribute('aria-pressed', String(app.view === 'map'));
  $('#mapShell').classList.toggle('is-active', app.view === 'map');
  if (app.view === 'map') {
    ensureMap();
    if (app.map && app.map._container) setTimeout(() => app.map.invalidateSize(), 60);
  }
  if (rerender) render();
}

/* ------------------------------------------------------------- url */

function syncUrl(openId) {
  const params = new URLSearchParams();
  // All India default/complete search me s= omit; state page/deep link par s=.
  if (app.slug !== 'all') params.set('s', app.slug);
  if (app.query) params.set('q', app.query);
  if (app.category !== 'All') params.set('c', app.category);
  if (app.tag !== 'All') params.set('t', app.tag);
  if (app.district !== 'All') params.set('d', app.district);
  if (app.view === 'map') params.set('v', 'map');
  const id = openId !== undefined ? openId : app.openId;
  if (id) params.set('id', id);
  try {
    history.replaceState(null, '', '#' + params.toString());
  } catch (e) { /* ignore */ }
}

/* ------------------------------------------------------------- events */

function bindEvents() {
  // state tabs + dropdown
  $('#stateTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-slug]');
    if (btn) switchState(btn.dataset.slug);
  });
  $('#stateSelect')?.addEventListener('change', async (e) => {
    const value = e.target.value;
    const slug = value === 'All' ? 'all' : value;
    app.stateFilter = value;
    app.district = 'All';
    // Funnel filter lagte hi category tab "All places" par aa jaye.
    app.category = 'All';
    clearAutoQuery();
    if (slug !== app.slug) {
      await switchState(slug, false);
    } else {
      buildStateFilterOptions();
      buildChips();
      buildDistricts();
      render();
    }
  });

  // Search ke side wala single filter button -> State + District panel
  const filterToggle = $('#filterToggle');
  const filterPanel = $('#searchFilterPanel');
  const setFilterPanel = (open) => {
    if (!filterToggle || !filterPanel) return;
    filterPanel.hidden = !open;
    filterToggle.setAttribute('aria-expanded', String(open));
  };
  filterToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    setFilterPanel(filterPanel ? filterPanel.hidden : false);
  });
  document.addEventListener('click', (e) => {
    if (!filterPanel || filterPanel.hidden) return;
    if (filterPanel.contains(e.target) || filterToggle?.contains(e.target)) return;
    setFilterPanel(false);
  });

  // categories: click par search box me state(category) query, e.g. goa(monument).
  // Empty result par auto reset/fallback nahi - normal empty state + reset button.
  $('#categoryChips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cat]');
    if (!chip) return;
    const cat = chip.dataset.cat;
    app.category = cat;
    const input = $('#searchInput');
    if (cat === 'All') {
      if (app.autoQuery) {
        app.query = '';
        app.autoQuery = false;
        if (input) input.value = '';
      }
    } else {
      app.query = categorySearchQuery(cat);
      app.autoQuery = true;
      if (input) input.value = app.query;
    }
    buildChips();
    render();
  });

  // tags (extra filters)
  $('#tagChips')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-tag]');
    if (!chip) return;
    app.tag = app.tag === chip.dataset.tag ? 'All' : chip.dataset.tag;
    $$('#tagChips .tag-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.tag === app.tag)));
    render();
  });

  // district + sort
  $('#districtSelect')?.addEventListener('change', (e) => {
    app.district = e.target.value;
    // Funnel filter lagte hi category tab "All places" par aa jaye.
    app.category = 'All';
    clearAutoQuery();
    buildChips();
    render();
  });

  $('#sortSelect').addEventListener('change', (e) => {
    const value = e.target.value;
    if (value === 'nearest' || value === 'farthest') return enableNearMe(value);
    // Nearest/Farthest se wapas aane par location-based state bhi clear karo
    // taaki distance pills/order turant revert ho jayein.
    app.sort = value;
    app.userPos = null;
    render();
  });

  // search
  let searchTimer = null;
  $('#searchInput').addEventListener('input', (e) => {
    const value = e.target.value;
    app.autoQuery = false;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
      app.query = value;
      if (value.trim() && !app.searchPlaces) {
        $('#resultsTitle').textContent = `Search results for ${value.trim()}`;
        renderSkeletons();
        await loadSearchIndex();
        if (app.query === value) render();
        return;
      }
      render();
    }, 140);
  });

  // view toggle
  $('#viewGrid').addEventListener('click', () => setView('grid'));
  $('#viewMap').addEventListener('click', () => setView('map'));

  // random
  $('#randomBtn').addEventListener('click', () => {
    const list = getFiltered();
    const pool = list.length ? list : app.places;
    const place = pool[Math.floor(Math.random() * pool.length)];
    if (place) openModal(place);
  });

  // theme
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // PWA install — chhupa rehta hai, browser prompt milne par hi dikhta hai
  const installLink = $('#installLink');
  if (installLink) {
    const reveal = () => { if (window.bdInstallPrompt?.available()) installLink.hidden = false; };
    window.addEventListener('bd:pwa-available', reveal);
    reveal();
    installLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('bd:install-app'));
      installLink.hidden = true;
    });
  }

  // Invisible sentinel paas aane par next chunk auto-load (no button/baaki text).
  window.addEventListener('scroll', maybeLoadMore, { passive: true });
  window.addEventListener('resize', maybeLoadMore, { passive: true });

  // grid interactions
  $('#grid').addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open) {
      e.stopPropagation();
      const place = findPlace(open.dataset.open);
      if (place) openModal(place);
      return;
    }
    if (e.target.closest('[data-reset]')) {
      resetFilters();
      return;
    }
    const card = e.target.closest('.card[data-id]');
    if (card) {
      const place = findPlace(card.dataset.id);
      if (place) openModal(place);
    }
  });

  // modal events
  $('#modal').addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeModal(); return; }
    const thumb = e.target.closest('[data-gallery]');
    if (thumb) {
      const idx = Number(thumb.dataset.gallery);
      const photo = (app.modalPhotos || [])[idx];
      if (!photo) return;
      const media = $('#modalMedia');
      let hero = $('#modalHeroImg', media);
      if (!hero) {
        hero = document.createElement('img');
        hero.id = 'modalHeroImg';
        hero.onerror = () => imgRetry(hero);
        media.insertBefore(hero, media.firstChild);
      }
      hero.alt = $('#modalTitle')?.textContent || '';
      hero.src = photo.image;
      hero.style.display = '';
      const cred = $('#modalCredit');
      if (cred) cred.innerHTML = photoCredit(photo);
      $$('.gallery-strip button', media).forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
      return;
    }
    const share = e.target.closest('[data-share]');
    if (share) { sharePlace(share.dataset.share); return; }
    if (e.target.closest('[data-reset]')) resetFilters();
  });

  // map popup details
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (!open) return;
    e.preventDefault();
    const place = findPlace(open.dataset.open);
    if (place) openModal(place);
  });

  // Category chip strip: scrollbar is hidden, so an ordinary mouse wheel would
  // otherwise scroll the page instead of the chips. Scroll sideways while there
  // is room, and hand the wheel back to the page at either end.
  const chipStrip = $('#categoryChips');
  if (chipStrip) {
    const wheelChips = (e) => {
      const max = chipStrip.scrollWidth - chipStrip.clientWidth;
      if (max <= 1) return;
      let delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= chipStrip.clientWidth;
      const next = Math.min(max, Math.max(0, chipStrip.scrollLeft + delta));
      if (next === chipStrip.scrollLeft) return;
      e.preventDefault();
      chipStrip.scrollLeft = next;
    };
    chipStrip.addEventListener('wheel', wheelChips, { passive: false });
    // Wheel chalane par "Filter by tag" ke aas-paas bhi yahi chips scroll honge.
    $('#moreFilters > summary')?.addEventListener('wheel', wheelChips, { passive: false });
  }

  // Footer "top" link: results ke start par lana hai — sticky filter bar
  // ("Filter by tag" wala toolbar) ke just neeche, filter hash bhi bachana hai.
  // Native smooth scroll lambi page par layout shift se ruk jata hai, isliye rAF.
  function scrollToResults() {
    const head = $('.results-head') || $('#resultsTitle');
    const bar = $('.toolbar-wrap');
    if (!head) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const start = window.scrollY || document.documentElement.scrollTop || 0;
    const barBottom = bar ? bar.getBoundingClientRect().bottom : 65;
    const target = Math.max(0, Math.round(
      head.getBoundingClientRect().top + start - barBottom - 12
    ));
    if (Math.abs(start - target) <= 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top: target, behavior: 'instant' });
      return;
    }
    const duration = Math.min(650, Math.max(280, Math.abs(target - start) * 0.28));
    const begin = performance.now();
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto'; // har frame instant, CSS smooth se nahi
    function step(now) {
      const p = Math.min(1, (now - begin) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      window.scrollTo(0, Math.round(start + (target - start) * eased));
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        window.scrollTo(0, target);
        root.style.scrollBehavior = previous;
      }
    }
    requestAnimationFrame(step);
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#topLink')) return;
    e.preventDefault();
    scrollToResults();
  });

  // keyboard
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (filterPanel && !filterPanel.hidden) { setFilterPanel(false); return; }
      closeModal();
    }
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      $('#searchInput').focus();
    }
  });

  window.addEventListener('hashchange', async () => {
    const params = new URLSearchParams(location.hash.slice(1));

    // Map / shared link se aaya hash poora sync karo — sirf tag aur state
    // nahi, balki search, category, district aur view bhi.
    const slug = params.get('s');
    const validSlug = slug === 'all' || (slug && app.index?.states.some((s) => s.slug === slug));
    const targetSlug = validSlug ? slug : app.slug;
    const stateChanged = targetSlug !== app.slug;
    if (stateChanged) await switchState(targetSlug, false);

    const wantedTag = params.get('t') || 'All';
    const wantedCat = params.get('c') || 'All';
    const wantedDistrict = params.get('d') || 'All';
    const wantedQuery = params.get('q') || '';
    let changed = stateChanged;

    if (app.tag !== wantedTag) { app.tag = wantedTag; changed = true; }
    if (app.category !== wantedCat) { app.category = wantedCat; changed = true; }
    if (app.district !== wantedDistrict) { app.district = wantedDistrict; changed = true; }
    if (app.query !== wantedQuery) {
      app.query = wantedQuery;
      const input = $('#searchInput');
      if (input) input.value = wantedQuery;
      if (wantedQuery.trim() && !app.searchPlaces) await loadSearchIndex();
      changed = true;
    }
    const wantedView = params.get('v') === 'map' ? 'map' : 'grid';
    if (wantedView !== app.view) { setView(wantedView, false); changed = true; }

    if (changed) {
      buildStateFilterOptions();
      buildChips();
      buildTagChips();
      buildDistricts();
      render();
    }

    const hashId = params.get('id');
    if (hashId) {
      const place = findPlace(hashId);
      if (place && !$('#modal').classList.contains('open')) {
        openModal(place, false);
        syncUrl(place.id);
      }
    } else if ($('#modal').classList.contains('open')) {
      closeModal();
    }
  });
}


function enableNearMe(mode) {
  if (!navigator.geolocation) {
    toast(t('geoUnavailable'));
    $('#sortSelect').value = app.sort;
    return;
  }
  toast(t('geoLoading'));
  navigator.geolocation.getCurrentPosition((pos) => {
    app.userPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    app.sort = mode === 'farthest' ? 'farthest' : 'nearest';
    render();
    toast(t('geoSorted'));
  }, () => {
    toast(t('geoDenied'));
    $('#sortSelect').value = app.sort;
  }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
}

/* ------------------------------------------------------------- go */

window.addEventListener('bd:langchange', async () => {
  if (!app.index) return;
  if (tLang() !== 'hinglish' && !app.descI18n) await loadDescI18n();
  renderStateTabs();
  buildStateFilterOptions();
  buildChips();
  buildTagChips();
  buildDistricts();
  render();
  if (app.openId) {
    const p = findPlace(app.openId);
    if (p) openModal(p, false);
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
