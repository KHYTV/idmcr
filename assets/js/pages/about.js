// about.html (BLUEPRINT §4.2): sticky TOC + sections from site.json
import { h, lt, icon, paras, externalLink, mailto } from '../lib/dom.js';
import { t, tr, trList } from '../lib/i18n.js';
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
  const table = (caption, cols, rows) => h('div', { class: 'table-wrap' }, h('table', { class: 'data-table' },
    h('caption', null, caption),
    h('thead', null, h('tr', null, cols.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((c, i) => (i === 0 ? lt('th', { scope: 'row' }, c) : lt('td', null, c))))))));
  const iconList = (list) => h('ul', { class: 'values' }, list.map((v) => h('li', null, icon(v.icon), h('div', null, lt('strong', null, v.title), h('br'), lt('span', null, v.text)))));
  const sections = [
    ['overview', t('about.overview'), [...paras(s.intro)]],
    ['mission', t('about.mission'), [lt('p', { class: 'lede' }, s.mission), ...paras(s.goals || {})]],
    s.focus && ['focus', t('about.focus'), [h('div', { class: 'focus-list' }, s.focus.map((f) => h('div', { class: 'focus-item' },
      lt('h3', null, f.title), lt('p', null, f.text), h('ul', null, trList(f.items).list.map((x) => h('li', null, x))))))]],
    ['values', t('about.values'), [iconList(s.values)]],
    s.partners && ['partners', t('about.partners'), [iconList(s.partners)]],
    s.activities && ['activities', t('about.activities'), [
      table(t('about.events'), [t('about.col.activity'), t('about.col.freq'), t('about.col.desc')], s.activities.map((x) => [x.name, x.freq, x.text])),
      s.publishing ? table(t('about.publishing'), [t('about.col.activity'), t('about.col.freq'), t('about.col.desc')], s.publishing.map((x) => [x.name, x.freq, x.text])) : null]],
    ['history', t('about.history'), [h('ol', { class: 'timeline' }, s.history.map((x) => h('li', null, h('span', { class: 'year' }, String(x.year)), lt('span', null, x.text))))]],
    s.facilities && ['facilities', t('about.facilities'), [
      table(t('about.facilities'), [t('about.col.use'), t('about.col.place'), t('about.col.area'), t('about.col.note')], s.facilities.map((x) => [x.use, x.place, x.area, x.note]))]],
    ['director', t('about.director'), [h('blockquote', { class: 'quote' }, paras(s.director.message),
      // no real name under a message that is still an example
      director && !/^\[(예시|Example)\]/.test((s.director.message.ko || [])[0] || '') ? h('footer', null, '— ', t('about.directorAttr', { name: tr(director.name) })) : null)]],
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
  ].filter(Boolean);
  const toc = h('nav', { class: 'toc', 'aria-label': t('about.toc') }, h('ul', null, sections.map(([id, title]) => h('li', null, h('a', { href: '#' + id }, title)))));
  const content = h('div', { class: 'content-sections' }, sections.map(([id, title, body]) =>
    h('section', { id, 'aria-labelledby': id + '-title' }, h('h2', { id: id + '-title' }, title), body)));
  root.append(h('div', { class: 'container with-toc' }, toc, content));
}
