// Header, mobile menu, dropdowns, footer, breadcrumb, example notice, CTA (BLUEPRINT §2, D2, D7, D8)
import { h, clear, svg, icon, lt, externalLink, link, mailto, announce } from './dom.js';
import { t, tr, getLang, setLang } from './i18n.js';
import { loadData, isOpen } from './data.js';

const S = { loaded: false, menu: null, site: null, opps: [], leaf: null, listeners: false };
const page = document.body.dataset.page;
const section = document.body.dataset.section || '';

export const getSite = () => S.site;

/** Brand mark: the institute's official IDMCR logo (decorative; the name text beside it is the label). */
export function brandMark(cls = 'brand__mark') {
  return h('img', { class: cls, src: 'assets/img/logo-mark.png', alt: '', width: 298, height: 148, decoding: 'async' });
}

/** Lockup: logo mark | site name (current language). The full English name wraps on narrow screens. */
function lockup(extraCls) {
  const site = S.site;
  const name = tr(site.name);
  // Keep the Korean suffix together at narrow widths without abbreviating the institute.
  const label = !extraCls && getLang() === 'ko' && name.endsWith('연구소')
    ? [name.slice(0, -3), h('wbr'), '연구소'] : name;
  return h('a', { class: ['brand', extraCls], href: 'index.html' }, brandMark(),
    h('span', { class: 'brand__rule', 'aria-hidden': 'true' }),
    h('span', { class: 'brand__text' },
      h('span', { class: 'brand__name' }, label)));
}

async function load() {
  if (S.loaded) return;
  S.loaded = true;
  const [m, s, o] = await Promise.allSettled([loadData('menu'), loadData('site'), loadData('opportunities')]);
  if (m.status === 'fulfilled') S.menu = m.value.menu; else console.error('[layout] data/menu.json failed to load; keeping fallback nav');
  if (s.status === 'fulfilled') S.site = s.value.site; else console.error('[layout] data/site.json failed to load');
  if (o.status === 'fulfilled') S.opps = o.value.opportunities;
}

export async function renderLayout() {
  await load();
  renderNotice();
  renderHeader();
  renderFooter();
  renderBreadcrumb();
  if (!S.listeners) {
    S.listeners = true;
    addEventListener('hashchange', renderBreadcrumb);
    addEventListener('popstate', renderBreadcrumb);
    document.addEventListener('params:change', renderBreadcrumb);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onDocClick);
    matchMedia('(min-width:1024px)').addEventListener('change', () => closeMobile(false));
  }
}

/* ---------- notice ---------- */
function renderNotice() {
  // placeholderMode:false also hides item-level example badges (BLUEPRINT §10.4)
  document.documentElement.classList.toggle('examples-off', !!S.site && S.site.placeholderMode === false);
  const box = document.getElementById('example-notice');
  if (!box) return;
  clear(box);
  if (S.site && S.site.placeholderMode) {
    box.append(h('div', { class: 'example-notice', role: 'note' }, h('div', { class: 'container' }, h('p', null, t('notice.example')))));
  }
}

/* ---------- header ---------- */
function ctaVisible() {
  if (!S.menu || !S.menu.cta || !S.menu.cta.visible) return false;
  if (!S.site || !S.site.participation || !S.site.participation.showHeaderCta) return false;
  return S.opps.some((o) => o.kind === 'study' && isOpen(o));
}

function langToggle() {
  const other = getLang() === 'ko' ? 'en' : 'ko';
  return h('button', {
    type: 'button', class: 'lang-toggle', id: 'lang-toggle', lang: other,
    'aria-label': t('lang.toggleLabel'),
    on: { click: () => { setLang(other); announce(t('a11y.switched')); } }
  }, t('lang.toggle'));
}

function fileOf(href) { return new URL(href, location.href).pathname.split('/').pop() || 'index.html'; }
function currentFile() { return location.pathname.split('/').pop() || 'index.html'; }

/** Does a menu href match the current location (file + query/hash)? Returns specificity or 0. */
function hrefMatches(href) {
  if (/^https?:/.test(href)) return 0;
  const u = new URL(href, location.href);
  if (fileOf(href) !== currentFile()) return 0;
  if (u.hash) return u.hash === location.hash ? 3 : 0;
  if (u.search) {
    const cur = new URLSearchParams(location.search);
    for (const [k, v] of u.searchParams) if (cur.get(k) !== v) return 0;
    return 2;
  }
  return 1;
}

const JBNU_URL = 'https://www.jbnu.ac.kr';

/** Thin parent-university bar above the header: the university logo and an administrator entry. */
function renderUtilBar(header) {
  const old = document.getElementById('util-bar');
  if (old) old.remove();
  const bar = h('div', { class: 'util-bar', id: 'util-bar' }, h('div', { class: 'container util-bar__inner' },
    externalLink(JBNU_URL, h('img', { src: 'assets/img/jbnu-logo-white.png', alt: t('org.affiliated'), width: 198, height: 50 }), { class: 'util-bar__logo' }),
    h('a', { class: 'util-bar__admin', href: 'admin/index.html' }, icon('lock'), t('admin.login'))));
  header.parentNode.insertBefore(bar, header);
}

function renderHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  renderUtilBar(header);
  const hadFocus = document.activeElement && document.activeElement.id;
  if (!S.menu || !S.site) {
    // Fallback: keep the static nav, add the language toggle once.
    if (!header.querySelector('#lang-toggle')) header.append(langToggle());
    else header.querySelector('#lang-toggle').replaceWith(langToggle());
    return;
  }
  clear(header);
  const brand = lockup();

  const nav = h('nav', { class: 'nav', id: 'site-menu', 'aria-label': t('a11y.mainNav') });
  const ul = h('ul', { class: 'nav__list' });
  for (const item of S.menu.header.filter((i) => i.visible !== false)) {
    const li = h('li', { class: 'nav__item' });
    const row = h('div', { class: 'nav__row' });
    const isCurrent = item.id === section;
    row.append(lt('a', { class: ['nav__link', isCurrent && 'is-current'], href: item.href, 'aria-current': isCurrent ? 'page' : null }, item.label));
    const kids = (item.children || []).filter((c) => c.visible !== false);
    if (kids.length) {
      const subId = 'sub-' + item.id;
      const btn = h('button', {
        type: 'button', class: 'nav__sub-toggle', id: 'subtoggle-' + item.id, 'aria-expanded': 'false', 'aria-controls': subId,
        'aria-label': t('a11y.submenu', { label: tr(item.label) }), on: { click: () => toggleSub(btn) }
      }, icon('chevron'));
      row.append(btn);
      const sub = h('ul', { class: 'nav__sub', id: subId, hidden: true });
      const best = Math.max(0, ...kids.map((c) => hrefMatches(c.href)));
      for (const c of kids) {
        const cur = best > 0 && hrefMatches(c.href) === best && (best > 1 || fileOf(c.href) !== fileOf(item.href));
        sub.append(h('li', null, c.external ? externalLink(c.href, tr(c.label)) : lt('a', { href: c.href, 'aria-current': cur ? 'page' : null }, c.label)));
      }
      li.append(row, sub);
    } else li.append(row);
    ul.append(li);
  }
  nav.append(ul);
  const cta = ctaVisible() ? S.menu.cta : null;
  if (cta) nav.append(h('div', { class: 'nav__cta-mobile' }, lt('a', { class: 'btn btn--primary', href: cta.href }, cta.label)));

  const actions = h('div', { class: 'site-header__actions' });
  if (cta) actions.append(lt('a', { class: 'btn btn--primary btn--sm btn--cta', href: cta.href }, cta.label));
  actions.append(langToggle());
  const navToggle = h('button', {
    type: 'button', class: 'nav-toggle', id: 'nav-toggle', 'aria-expanded': 'false', 'aria-controls': 'site-menu',
    'aria-label': t('a11y.menu'), on: { click: () => (nav.classList.contains('is-open') ? closeMobile(true) : openMobile()) }
  }, icon('menu'));
  actions.append(navToggle);

  // Tab order follows the two-tier masthead: identity, controls, then navigation.
  header.append(h('div', { class: 'container site-header__inner' }, brand, actions, nav));
  if (hadFocus) { const el = document.getElementById(hadFocus); if (el) el.focus({ preventScroll: true }); }
}

function toggleSub(btn, force) {
  const open = force !== undefined ? force : btn.getAttribute('aria-expanded') !== 'true';
  if (open) document.querySelectorAll('.nav__sub-toggle[aria-expanded="true"]').forEach((b) => b !== btn && toggleSub(b, false));
  btn.setAttribute('aria-expanded', String(open));
  const sub = document.getElementById(btn.getAttribute('aria-controls'));
  if (sub) sub.hidden = !open;
}

function openMobile() {
  const nav = document.getElementById('site-menu');
  const btn = document.getElementById('nav-toggle');
  nav.classList.add('is-open');
  document.body.classList.add('menu-open');
  btn.setAttribute('aria-expanded', 'true');
  btn.setAttribute('aria-label', t('a11y.close'));
  btn.replaceChildren(icon('close'));
}

function closeMobile(returnFocus) {
  const nav = document.getElementById('site-menu');
  const btn = document.getElementById('nav-toggle');
  if (!nav || !btn || !nav.classList.contains('is-open')) return;
  nav.classList.remove('is-open');
  document.body.classList.remove('menu-open');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', t('a11y.menu'));
  btn.replaceChildren(icon('menu'));
  if (returnFocus) btn.focus();
}

function onKey(e) {
  if (e.key !== 'Escape') return;
  const openBtn = document.querySelector('.nav__sub-toggle[aria-expanded="true"]');
  if (openBtn) { toggleSub(openBtn, false); openBtn.focus(); return; }
  const nav = document.getElementById('site-menu');
  if (nav && nav.classList.contains('is-open')) closeMobile(true);
}

function onDocClick(e) {
  // The toggle swaps its icon on click, so the original target may already be detached.
  if (!e.target.isConnected) return;
  if (!e.target.closest('.nav__item')) document.querySelectorAll('.nav__sub-toggle[aria-expanded="true"]').forEach((b) => toggleSub(b, false));
  const nav = document.getElementById('site-menu');
  if (nav && nav.classList.contains('is-open') && !e.target.closest('#site-header')) closeMobile(false);
  // Following an in-page link from the mobile menu closes it.
  if (e.target.closest('#site-menu a')) closeMobile(false);
}

/* ---------- footer ---------- */
function newsletterHref() {
  const nl = S.site.newsletter || {};
  return nl.visible && nl.url ? nl.url : mailto(S.site.email, t('mail.news'));
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer || !S.site) return;
  clear(footer);
  const site = S.site;

  // 0. call-to-action band (dark, grain) above the footer, except where the page already is the call to action
  const cta = page !== 'home' && page !== 'join' ? h('div', { class: 'cta-band' }, h('div', { class: 'container cta-band__inner' },
    h('div', null,
      h('p', { class: 'eyebrow-pill eyebrow-pill--dark' }, h('span', { class: 'eyebrow-pill__dot', 'aria-hidden': 'true' }), t('cta.eyebrow')),
      h('h2', { class: 'cta-band__title' }, t('cta.title')),
      h('p', { class: 'cta-band__text' }, t('cta.text'))),
    h('div', { class: 'cta-band__actions' },
      h('a', { class: 'btn btn--pill btn--light', href: 'join.html' }, t('cta.join'), h('span', { 'aria-hidden': 'true' }, ' →')),
      site.email ? h('a', { class: 'btn btn--pill btn--ghost-light', href: mailto(site.email) }, t('cta.contact')) : null))) : null;

  // 1. local footer (light): lockup + action, link columns, contact line
  const head = h('div', { class: 'footer-local__head' }, lockup('brand--footer'));
  const menuCta = S.menu && S.menu.cta;
  if (menuCta && ctaVisible()) head.append(lt('a', { class: 'btn btn--primary btn--pill', href: menuCta.href }, menuCta.label));
  const local = h('div', { class: 'footer-local' }, h('div', { class: 'container' }, head));
  if (S.menu) {
    const nav = h('nav', { class: 'footer__nav', 'aria-label': t('a11y.footerNav') });
    for (const group of S.menu.footer) {
      const ul = h('ul');
      for (const l of group.links.filter((x) => x.visible !== false)) {
        const href = l.id === 'foot-newsletter' ? newsletterHref() : l.href;
        ul.append(h('li', null, /^https?:/.test(href) ? externalLink(href, tr(l.label)) : lt('a', { href }, l.label)));
      }
      nav.append(h('div', null, lt('h2', null, group.heading), ul));
    }
    local.firstChild.append(nav);
  }
  local.firstChild.append(h('p', { class: 'footer-local__contact' },
    lt('span', null, site.address), ' · ', site.email ? [h('a', { href: mailto(site.email) }, site.email), ' · '] : null, h('a', { href: 'about.html#contact' }, t('footer.directions'))));

  // 2. global footer (dark): university logo + utility links + legal lines
  const legal = h('div', { class: 'footer-global__links' });
  if (S.menu) {
    const util = S.menu.utility.filter((u) => u.visible !== false);
    if (util.length) legal.append(h('nav', { class: 'footer__utility', 'aria-label': t('a11y.utilityNav') }, util.map((u) => (u.external ? externalLink(u.href, tr(u.label)) : lt('a', { href: u.href }, u.label)))));
  }
  legal.append(lt('p', null, site.affiliation));
  legal.append(lt('p', null, site.license));
  if (site.placeholderMode) legal.append(h('p', null, t('footer.disclaimer')));
  legal.append(h('p', null, `© ${new Date().getFullYear()} ${tr(site.name)} · ${t('footer.updated')} `,
    h('time', { class: 'mono', datetime: site.updated }, site.updated)));
  const global = h('div', { class: 'footer-global' }, h('div', { class: 'container footer-global__inner' },
    externalLink(JBNU_URL, h('img', { src: 'assets/img/jbnu-logo-white.png', alt: t('org.jbnu'), width: 198, height: 50 }), { class: 'footer-global__logo' }),
    legal),
    h('div', { class: 'container footer-global__mark', 'aria-hidden': 'true' }, site.shortName || ''));

  footer.append(...[cta, local, global].filter(Boolean));
}

/* ---------- breadcrumb ---------- */
export function setBreadcrumbLeaf(L) { S.leaf = L; renderBreadcrumb(); }

function cut(s) { return s.length > 40 ? s.slice(0, 40) + '…' : s; }

function renderBreadcrumb() {
  const nav = document.getElementById('breadcrumb');
  if (!nav) return;
  nav.setAttribute('aria-label', t('a11y.breadcrumb'));
  const items = [{ text: t('a11y.home'), href: 'index.html' }];
  const sec = S.menu && S.menu.header.find((i) => i.id === section);
  if (sec) {
    items.push({ text: tr(sec.label), href: sec.href });
    const kids = (sec.children || []).filter((c) => c.visible !== false && !/^https?:/.test(c.href));
    let best = null, score = 0;
    for (const c of kids) {
      const s = hrefMatches(c.href);
      // a plain-file child only counts when it is not the section page itself
      if (s > score && (s > 1 || fileOf(c.href) !== fileOf(sec.href))) { best = c; score = s; }
    }
    if (best) items.push({ text: tr(best.label), href: best.href });
  } else if (page !== 'home') {
    items.push({ text: t('page.' + page + '.title') });
  }
  if (S.leaf) items.push({ text: cut(tr(S.leaf)) });
  const ol = h('ol');
  items.forEach((it, i) => {
    const last = i === items.length - 1;
    ol.append(h('li', null, last ? h('span', { 'aria-current': 'page' }, it.text) : h('a', { href: it.href }, it.text)));
  });
  nav.replaceChildren(ol);
}
