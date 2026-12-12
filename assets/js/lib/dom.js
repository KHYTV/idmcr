// DOM helpers. innerHTML is never used with data (BLUEPRINT §5.2).
import { t, trInfo, trList } from './i18n.js';
import { ICONS } from './config.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** h('a', {href, class, on:{click}}, ...children). Strings become text nodes. */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) setAttrs(el, attrs);
  append(el, children);
  return el;
}

function setAttrs(el, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'on') { for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn); continue; }
    if (k === 'text') { el.textContent = v; continue; }
    if (k === 'class') { el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v; continue; }
    if (k === 'props') { Object.assign(el, v); continue; }
    el.setAttribute(k, v === true ? '' : String(v));
  }
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false || c === '') continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function svg(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) { if (v !== null && v !== undefined) el.setAttribute(k, String(v)); }
  for (const c of children.flat(Infinity)) { if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
  return el;
}

/** Sprite icon, decorative. */
export function icon(name, cls = '') {
  return svg('svg', { class: ('icon ' + cls).trim(), 'aria-hidden': 'true', focusable: 'false' }, svg('use', { href: ICONS + '#i-' + name }));
}

/** Element with localized text; marks fallback language (BLUEPRINT §6, §7). */
export function lt(tag, attrs, L) {
  const info = trInfo(L);
  const el = h(tag, attrs, info.text);
  if (info.fallback) {
    el.setAttribute('lang', info.lang);
    if (info.lang === 'ko') el.append(h('span', { class: 'fallback-marker', lang: document.documentElement.lang }, t('lang.fallback')));
  }
  return el;
}

/** Paragraphs from LP. */
export function paras(LP) {
  const { list, lang, fallback } = trList(LP);
  return list.map((p) => h('p', fallback ? { lang } : null, p));
}

export function isExternal(href) { return /^https?:\/\//i.test(href || ''); }

/** External link: new tab, noopener, ↗, hidden "(opens in new tab)". */
export function externalLink(href, children, attrs = {}) {
  const cls = ['ext', attrs.class].filter(Boolean).join(' ');
  return h('a', { ...attrs, class: cls, href, target: '_blank', rel: 'noopener' }, children, h('span', { class: 'visually-hidden' }, ' ' + t('a11y.newTab')));
}

/** Smart link: external when absolute http(s). */
export function link(href, children, attrs = {}) {
  return isExternal(href) ? externalLink(href, children, attrs) : h('a', { ...attrs, href }, children);
}

let announceTimer;
export function announce(msg) {
  const el = document.getElementById('a11y-status');
  if (!el) return;
  el.textContent = '';
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { el.textContent = msg; }, 60);
}

export function debounce(fn, ms) {
  let id;
  return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
}

export function mailto(email, subject) {
  return 'mailto:' + email + (subject ? '?subject=' + encodeURIComponent(subject) : '');
}

/** Remember which control had focus (by data-focus-key) so re-renders can restore it. */
export function focusKey() {
  const a = document.activeElement;
  return a && a.dataset ? a.dataset.focusKey || null : null;
}
export function restoreFocus(root, key) {
  if (!key) return;
  const el = root.querySelector(`[data-focus-key="${CSS.escape(key)}"]`);
  if (el) el.focus({ preventScroll: true });
}
