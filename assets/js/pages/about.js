// about.html (BLUEPRINT §4.2): sticky TOC + sections from site.json
import { h, lt, icon, paras, externalLink, mailto } from '../lib/dom.js';
import { t, tr } from '../lib/i18n.js';
import { loadData } from '../lib/data.js';
import { withData } from '../lib/components.js';

let first = true;
export async function render(ctx) {
  await withData(ctx.root, ['site', 'people'], loadData, (D) => build(ctx.root, D));
  if (first && location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ behavior: 'instant' }); }
  first = false;
}

function build(root, D) {
  const s = D.site;
  const director = D.peopleById.get(s.director && s.director.person);
  const sections = [
    ['overview', t('about.overview'), [
      ...paras(s.intro),
      h('h3', null, t('about.values')),
      h('ul', { class: 'values' }, s.values.map((v) => h('li', null, icon(v.icon), h('div', null, lt('strong', null, v.title), h('br'), lt('span', null, v.text)))))]],
    ['mission', t('about.mission'), [lt('p', { class: 'lede' }, s.mission)]],
    ['history', t('about.history'), [h('ol', { class: 'timeline' }, s.history.map((x) => h('li', null, h('span', { class: 'year' }, String(x.year)), lt('span', null, x.text))))]],
    ['director', t('about.director'), [h('blockquote', { class: 'quote' }, paras(s.director.message),
      director ? h('footer', null, '— ', t('about.directorAttr', { name: tr(director.name) })) : null)]],
    ['ethics', t('about.ethics'), [
      h('p', null, h('strong', null, s.ethics.irb)), ...paras(s.ethics.text),
      s.participantEmail ? h('p', null, t('about.participantContact') + ': ', h('a', { href: mailto(s.participantEmail) }, s.participantEmail)) : null]],
    ['contact', t('about.contact'), [
      h('dl', { class: 'dl' },
        h('dt', null, t('about.address')), lt('dd', null, s.address),
        h('dt', null, t('common.email')), h('dd', null, h('a', { href: mailto(s.email) }, s.email)),
        s.phone ? [h('dt', null, t('about.phone')), h('dd', null, h('a', { href: 'tel:' + s.phone.replace(/[^+\d]/g, '') }, s.phone))] : null),
      h('div', { class: 'map-box' }, icon('location'), h('p', null, t('about.mapBox'))),
      s.mapUrl ? h('p', null, externalLink(s.mapUrl, t('about.mapLink'))) : null]],
    ['press', t('about.press'), [
      h('p', null, t('about.pressText')),
      h('p', null, t('common.email') + ': ', h('a', { href: mailto(s.pressEmail || s.email, t('mail.press')) }, s.pressEmail || s.email)),
      h('h3', null, t('about.pressTopics')),
      h('ul', null, s.pressTopics.map((x) => lt('li', null, x))),
      h('p', null, h('a', { href: 'publications.html' }, t('about.pressLink')))]]
  ];
  const toc = h('nav', { class: 'toc', 'aria-label': t('about.toc') }, h('ul', null, sections.map(([id, title]) => h('li', null, h('a', { href: '#' + id }, title)))));
  const content = h('div', { class: 'content-sections' }, sections.map(([id, title, body]) =>
    h('section', { id, 'aria-labelledby': id + '-title' }, h('h2', { id: id + '-title' }, title), body)));
  root.append(h('div', { class: 'container with-toc' }, toc, content));
}
