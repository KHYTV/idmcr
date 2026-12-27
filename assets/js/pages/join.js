// join.html (BLUEPRINT §4.10): students, positions, studies, collaboration, newsletter
import { h, lt, icon, paras, externalLink, mailto } from '../lib/dom.js';
import { t, tr, formatDate } from '../lib/i18n.js';
import { loadData, isOpen, daysUntil } from '../lib/data.js';
import { withData, disclosure, exampleBadge, badge } from '../lib/components.js';
import { DEADLINE_SOON_DAYS } from '../lib/config.js';

let first = true;
export async function render(ctx) {
  await withData(ctx.root, ['site', 'people', 'opportunities'], loadData, (D) => build(ctx.root, D));
  if (first && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  first = false;
}

function deadline(o) {
  if (!o.closes) return h('span', { class: 'mono xs' }, t('common.deadline') + ': ' + t('common.rolling'));
  const d = daysUntil(o.closes);
  return h('span', { class: 'badge-row' }, h('span', { class: 'mono xs' }, t('common.deadline') + ': ', h('time', { datetime: o.closes }, formatDate(o.closes))),
    d !== null && d >= 0 && d <= DEADLINE_SOON_DAYS ? badge('urgent', t('badge.urgent')) : null);
}

function build(root, D) {
  const s = D.site;
  const positions = D.opportunities.filter((o) => o.kind === 'position' && isOpen(o));
  const studies = D.opportunities.filter((o) => o.kind === 'study' && isOpen(o));
  const nl = s.newsletter || {};
  const sections = [
    (s.faq || []).length > 0 && ['students', t('join.students'), [
      h('h3', null, t('join.faq')),
      h('div', null, s.faq.map((f) => disclosure(tr(f.q), lt('p', null, f.a)))),
      s.email ? h('p', null, h('a', { class: 'btn btn--primary', href: mailto(s.email, t('mail.apply')) }, icon('mail'), t('common.applyMail'))) : null]],
    positions.length > 0 && ['positions', t('join.positions'), h('div', { class: 'grid grid--2' }, positions.map((o) => h('article', { class: 'card' },
          h('div', { class: 'card__meta' }, o.positionType ? lt('span', { class: 'label' }, o.positionType) : null, exampleBadge(o)),
          lt('h3', { class: 'card__title' }, o.title),
          lt('p', { class: 'card__text' }, o.summary),
          paras(o.details),
          deadline(o),
          h('div', { class: 'btn-row' }, o.applyUrl ? externalLink(o.applyUrl, t('common.apply'), { class: 'btn btn--primary' })
            : (o.contactEmail || s.email) && h('a', { class: 'btn btn--primary', href: mailto(o.contactEmail || s.email, t('mail.apply') + ' ' + tr(o.title)) }, t('common.applyMail'))))))],
    studies.length > 0 && ['participate', t('join.participate'), [
      h('p', { class: 'plain-box' }, h('strong', null, t('join.voluntary'))),
      h('div', { class: 'grid grid--2' }, studies.map((o) => h('article', { class: 'card' },
            h('div', { class: 'card__meta' }, exampleBadge(o)),
            lt('h3', { class: 'card__title' }, o.title),
            lt('p', { class: 'card__text' }, o.summary),
            h('dl', { class: 'dl small' },
              o.audience ? [h('dt', null, t('common.audience')), lt('dd', null, o.audience)] : null,
              o.duration ? [h('dt', null, t('common.duration')), lt('dd', null, o.duration)] : null,
              o.reward ? [h('dt', null, t('common.reward')), lt('dd', null, o.reward)] : null,
              o.irb ? [h('dt', null, t('common.irb')), h('dd', null, o.irb)] : null),
            deadline(o),
            o.url ? h('div', { class: 'btn-row' }, externalLink(o.url, t('common.takePart') + ' · ' + t('common.external'), { class: 'btn btn--primary' })) : null)))]],
    ['collaborate', t('join.collaborate'), [
      h('ul', { class: 'values' }, (s.partners || []).map((v) => h('li', null, icon(v.icon), h('div', null, lt('strong', null, v.title), h('br'), lt('span', null, v.text))))),
      h('h3', null, t('join.contact')), lt('p', null, s.address),
      s.email ? h('a', { class: 'btn btn--primary', href: mailto(s.email, t('mail.collab')) }, icon('mail'), t('join.collabCta')) : null]],
    nl.visible && nl.url && ['newsletter', t('join.newsletter'), [
      h('p', null, t('join.newsletterText')), externalLink(nl.url, t('join.newsletterExternal'), { class: 'btn btn--primary' })]]
  ].filter(Boolean);
  const subnav = h('nav', { class: 'subnav', 'aria-label': t('join.subnav') }, h('div', { class: 'container' },
    h('div', { class: 'chips' }, sections.map(([id, title]) => h('a', { class: 'chip', href: '#' + id }, title)))));
  if (sections.length > 1) root.append(subnav);
  root.append(h('div', { class: 'container join-sections' }, sections.map(([id, title, body]) =>
    h('section', { id, 'aria-labelledby': id + '-title' }, h('h2', { id: id + '-title' }, title), body))));
}
