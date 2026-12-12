// i18n: language state, UI strings, localized data fields, dates (BLUEPRINT §7)
import { STRINGS } from './strings.js';
import { STORAGE_KEY } from './config.js';

let lang = document.documentElement.lang === 'en' ? 'en' : 'ko';

export const getLang = () => lang;

/** UI string by key, with {var} interpolation. Falls back to ko, then the key. */
export function t(key, vars) {
  let s = STRINGS[lang][key];
  if (s === undefined) s = STRINGS.ko[key];
  if (s === undefined) s = key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/** Localized data field L = {ko, en}. Returns a plain string. */
export function tr(L) {
  if (L == null) return '';
  if (typeof L === 'string') return L;
  return L[lang] || L.ko || L.en || '';
}

/** Like tr() but reports which language was used, for lang attributes and the "(한국어)" marker. */
export function trInfo(L) {
  if (L == null) return { text: '', lang, fallback: false };
  if (typeof L === 'string') return { text: L, lang, fallback: false };
  if (L[lang]) return { text: L[lang], lang, fallback: false };
  const other = lang === 'ko' ? 'en' : 'ko';
  return { text: L[other] || '', lang: other, fallback: !!L[other] };
}

/** Localized paragraph list LP = {ko:[], en:[]}. */
export function trList(LP) {
  if (!LP) return { list: [], lang, fallback: false };
  if (Array.isArray(LP[lang]) && LP[lang].length) return { list: LP[lang], lang, fallback: false };
  const other = lang === 'ko' ? 'en' : 'ko';
  return { list: LP[other] || [], lang: other, fallback: true };
}

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key in STRINGS.ko) el.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

let pageTitle = null; // set by detail pages
export function setPageTitle(text) { pageTitle = text; updateTitle(); }
function updateTitle() {
  const page = document.body.dataset.page;
  const name = t('site.name');
  if (page === 'home') { document.title = name; return; }
  const p = pageTitle || t('page.' + page + '.title');
  document.title = p + ' | ' + name;
}

export function initI18n() {
  if (lang === 'en') applyStatic();
  updateTitle();
}

export function setLang(l) {
  if (l !== 'ko' && l !== 'en') return;
  lang = l;
  try { localStorage.setItem(STORAGE_KEY, l); } catch (e) { /* ignore */ }
  document.documentElement.lang = l;
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(history.state, '', u); }
  applyStatic();
  pageTitle = null;
  updateTitle();
  document.dispatchEvent(new CustomEvent('lang:change', { detail: { lang: l } }));
}

export function onLangChange(fn) {
  document.addEventListener('lang:change', (e) => fn(e.detail.lang));
}

/** Parse YYYY, YYYY-MM, YYYY-MM-DD or YYYY-MM-DDTHH:mm as a local date. */
export function parseDate(s) {
  if (!s) return null;
  const m = String(s).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  return new Date(+m[1], m[2] ? +m[2] - 1 : 0, m[3] ? +m[3] : 1, m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => String(n).padStart(2, '0');

/** style: 'short' (mono lists, D31) | 'long' (detail pages) | 'time' (HH:mm) */
export function formatDate(s, style = 'short') {
  const d = parseDate(s);
  if (!d) return '';
  const parts = String(s).split('T')[0].split('-').length; // 1 = year, 2 = month, 3 = day
  if (style === 'time') return pad(d.getHours()) + ':' + pad(d.getMinutes());
  if (style === 'short') {
    if (lang === 'ko') return parts === 1 ? String(d.getFullYear()) : parts === 2 ? `${d.getFullYear()}.${pad(d.getMonth() + 1)}` : `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
    return parts === 1 ? String(d.getFullYear()) : parts === 2 ? `${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}` : `${d.getDate()} ${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`;
  }
  const opts = parts === 1 ? { year: 'numeric' } : parts === 2 ? { year: 'numeric', month: 'long' } : { year: 'numeric', month: 'long', day: 'numeric' };
  return new Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'en-US', opts).format(d);
}

export const formatNumber = (n) => Number(n).toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US');

/** Today's local date at 00:00. */
export function today() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
