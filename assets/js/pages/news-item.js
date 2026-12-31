// news-item.html?id= (BLUEPRINT §4.9)
import { h, lt, paras, externalLink, link } from '../lib/dom.js';
import { t, tr, formatDate, parseDate, getLang, setPageTitle } from '../lib/i18n.js';
import { loadData, resolve } from '../lib/data.js';
import { getParams, projectHref, pubHref, personHref } from '../lib/url.js';
import { withData, exampleBadge, notFound, setMetaDescription, timeEl } from '../lib/components.js';
import { setBreadcrumbLeaf } from '../lib/layout.js';

export async function render(ctx) {
  await withData(ctx.root, ['news', 'people', 'projects', 'publications', 'areas'], loadData, (D) => build(ctx.root, D));
}

function build(root, D) {
  const id = getParams().id;
  const n = id && D.newsById.get(id);
  const hero = document.querySelector('.page-hero');
  if (!n) {
    hero.querySelector('h1').textContent = t('state.notFound');
    notFound(root, 'news.html', t('common.backNews'));
    return;
  }
  setPageTitle(tr(n.title));
  setMetaDescription(tr(n.summary));
  setBreadcrumbLeaf(n.title);
  hero.querySelector('h1').replaceWith(lt('h1', null, n.title));
  hero.querySelector('.hero-meta')?.remove();
  hero.querySelector('.lede')?.remove();
  hero.querySelector('h1').before(h('div', { class: 'hero-meta' }, h('span', { class: 'label label-caps' }, t('news.category.' + n.category)), timeEl(n.date, 'long', ''), exampleBadge(n)));
  const author = n.author && D.peopleById.get(n.author);
  if (author) hero.querySelector('.container').append(h('p', { class: 'lede' }, t('common.byline', { name: tr(author.name) })));
  else hero.querySelector('.container').append(lt('p', { class: 'lede' }, n.summary));

  const lang = getLang();
  const dt = (s) => new Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'long', timeStyle: 'short' }).format(parseDate(s));
  const ev = n.event;
  const related = [
    ...resolve(n.projects, D.projectsById, 'project').map((p) => lt('a', { href: projectHref(p.id) }, p.title)),
    ...resolve(n.publications, D.publicationsById, 'publication').map((p) => lt('a', { href: pubHref(p.id) }, p.title)),
    ...resolve(n.people, D.peopleById, 'person').map((p) => h('a', { href: personHref(p.id) }, tr(p.name)))
  ];
  root.append(h('div', { class: 'container' }, h('article', { class: 'article' },
    ev ? h('div', { class: 'event-block' }, h('dl', { class: 'dl' },
      h('dt', null, t('common.when')), h('dd', null, h('time', { datetime: ev.start }, dt(ev.start)), ev.end ? ' – ' + formatDate(ev.end, 'time') : ''),
      h('dt', null, t('common.location')), h('dd', null, tr(ev.location), ev.online ? ' · ' + t('common.online') : '')),
      ev.registerUrl && parseDate(ev.start) >= new Date() ? externalLink(ev.registerUrl, t('common.register'), { class: 'btn btn--primary' }) : null) : null,
    n.image ? h('img', { class: 'detail-cover', src: n.image, alt: tr(n.imageAlt) || '', decoding: 'async' }) : null,
    lt('p', { class: 'lede' }, n.summary),
    paras(n.body),
    (n.externalUrl || (n.links || []).length) && n.category === 'award' ? h('h2', null, t('news.coverage')) : null,
    n.externalUrl ? h('p', null, externalLink(n.externalUrl, (n.outlet ? tr(n.outlet) : t('common.external')))) : null,
    (n.links || []).length ? h('ul', null, n.links.map((l) => h('li', null, link(l.url, tr(l.label))))) : null,
    related.length ? [h('h2', null, t('common.related')), h('ul', { class: 'link-list' }, related.map((a) => h('li', null, a)))] : null,
    h('p', null, h('a', { href: 'news.html' }, t('common.backNews'))))));
}
