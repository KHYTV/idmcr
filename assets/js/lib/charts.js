// Charts from data/figures.json (BLUEPRINT §6.11, team-reports/other.md §2.3).
// Output: figure > figcaption + svg[role=img] with generated <desc> + <details> table + source.
import { h, svg, lt } from './dom.js';
import { t, tr, trInfo, formatNumber, getLang } from './i18n.js';

const W = 640;
const fmt = (v, unit) => formatNumber(v) + (unit || '');
const labelsOf = (fig) => { const l = getLang(); return (fig.labels[l] && fig.labels[l].length ? fig.labels[l] : fig.labels.ko) || []; };

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function describe(fig, labels) {
  const parts = fig.series.map((s) => {
    const name = fig.series.length > 1 ? tr(s.name) + ': ' : '';
    return name + labels.map((lb, i) => `${lb} ${fmt(s.values[i], fig.unit)}`).join(', ');
  });
  return t('chart.' + fig.type) + '. ' + parts.join('. ') + '.';
}

function table(fig, labels, title) {
  return h('details', { class: 'chart__table' }, h('summary', null, t('common.viewTable')),
    h('table', null, h('caption', null, title),
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, t('common.item')), fig.series.map((s) => h('th', { scope: 'col' }, tr(s.name) || t('common.value'))))),
      h('tbody', null, labels.map((lb, i) => h('tr', null, h('th', { scope: 'row' }, lb), fig.series.map((s) => h('td', null, fmt(s.values[i], fig.unit))))))));
}

function barSvg(fig, labels) {
  const rowH = 40, top = 8, left = 170, right = 70;
  const n = labels.length, S = fig.series.length;
  const max = niceMax(Math.max(...fig.series.flatMap((s) => s.values)));
  const H = top + n * (rowH + (S - 1) * 18) + 24;
  const x = (v) => left + (v / max) * (W - left - right);
  const g = [];
  for (let k = 0; k <= 4; k++) { const xv = left + (k / 4) * (W - left - right); g.push(svg('line', { class: 'grid-line', x1: xv, x2: xv, y1: top, y2: H - 20 })); }
  let y = top;
  labels.forEach((lb, i) => {
    const blockH = rowH + (S - 1) * 18;
    g.push(svg('text', { x: left - 10, y: y + blockH / 2 + 5, 'text-anchor': 'end' }, lb));
    fig.series.forEach((s, j) => {
      const bh = S > 1 ? 16 : 24;
      const by = y + (blockH - S * bh - (S - 1) * 2) / 2 + j * (bh + 2);
      const cls = S > 1 ? 'series-' + j : (fig.highlight === i ? 'bar bar--hi' : 'bar');
      g.push(svg('rect', { class: cls, x: left, y: by, width: Math.max(1, x(s.values[i]) - left), height: bh, rx: 3 }));
      g.push(svg('text', { x: x(s.values[i]) + 6, y: by + bh / 2 + 5 }, fmt(s.values[i], fig.unit) + (S > 1 ? ' ' + tr(s.name) : '')));
    });
    y += blockH;
  });
  g.push(svg('line', { class: 'axis', x1: left, x2: left, y1: top, y2: H - 20 }));
  return { H, g };
}

function lineSvg(fig, labels) {
  const H = 320, left = 48, right = 120, top = 16, bottom = 40;
  const max = niceMax(Math.max(...fig.series.flatMap((s) => s.values)));
  const n = labels.length;
  const x = (i) => left + (n === 1 ? 0 : (i / (n - 1)) * (W - left - right));
  const y = (v) => top + (1 - v / max) * (H - top - bottom);
  const g = [];
  for (let k = 0; k <= 4; k++) {
    const v = (max * k) / 4;
    g.push(svg('line', { class: 'grid-line', x1: left, x2: W - right, y1: y(v), y2: y(v) }));
    g.push(svg('text', { x: left - 8, y: y(v) + 5, 'text-anchor': 'end' }, formatNumber(v)));
  }
  labels.forEach((lb, i) => g.push(svg('text', { x: x(i), y: H - 12, 'text-anchor': 'middle' }, lb)));
  g.push(svg('line', { class: 'axis', x1: left, x2: W - right, y1: y(0), y2: y(0) }));
  fig.series.forEach((s, j) => {
    const d = s.values.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join(' ');
    g.push(svg('path', { class: 'line series-' + j, d }));
    s.values.forEach((v, i) => {
      g.push(j % 2 === 0
        ? svg('circle', { class: 'series-' + j, cx: x(i), cy: y(v), r: 4.5 })
        : svg('rect', { class: 'series-' + j, x: x(i) - 4, y: y(v) - 4, width: 8, height: 8 }));
    });
    const last = s.values.length - 1;
    g.push(svg('text', { x: x(last) + 10, y: y(s.values[last]) + 5 }, `${tr(s.name)} ${fmt(s.values[last], fig.unit)}`));
  });
  return { H, g };
}

function dotSvg(fig, labels) {
  const rowH = 44, top = 24, left = 170, right = 60;
  const max = niceMax(Math.max(...fig.series.flatMap((s) => s.values)));
  const H = top + labels.length * rowH + 16;
  const x = (v) => left + (v / max) * (W - left - right);
  const g = [];
  fig.series.forEach((s, j) => {
    const lx = left + j * 150;
    g.push(j % 2 === 0 ? svg('circle', { class: 'series-' + j, cx: lx + 6, cy: 10, r: 6 }) : svg('rect', { class: 'series-' + j, x: lx, y: 4, width: 12, height: 12 }));
    g.push(svg('text', { x: lx + 18, y: 15 }, tr(s.name)));
  });
  labels.forEach((lb, i) => {
    const cy = top + i * rowH + rowH / 2;
    g.push(svg('text', { x: left - 10, y: cy + 5, 'text-anchor': 'end' }, lb));
    g.push(svg('line', { class: 'dot-track', x1: left, x2: W - right, y1: cy, y2: cy }));
    fig.series.forEach((s, j) => {
      const cx = x(s.values[i]);
      g.push(j % 2 === 0 ? svg('circle', { class: 'series-' + j, cx, cy, r: 7 }) : svg('rect', { class: 'series-' + j, x: cx - 6, y: cy - 6, width: 12, height: 12 }));
    });
    const vals = fig.series.map((s) => fmt(s.values[i], fig.unit)).join(' / ');
    g.push(svg('text', { x: W - right + 6, y: cy + 5, class: 'xs' }, vals));
  });
  return { H, g };
}

export function renderFigure(fig) {
  const id = 'fig-' + fig.id.replace(/^fig-/, '');
  const titleInfo = trInfo(fig.title);
  const labels = labelsOf(fig);
  const fEl = h('figure', { class: 'chart', 'data-figure': fig.id });
  fEl.append(lt('figcaption', { class: 'chart__title', id: id + '-title' }, fig.title));
  if (fig.type === 'stat') {
    const s = fig.series[0];
    fEl.append(h('div', { class: 'stats', role: 'list' }, labels.map((lb, i) => h('div', { class: 'stat', role: 'listitem' },
      h('span', { class: 'stat__value' }, fmt(s.values[i], fig.unit)), h('span', { class: 'stat__label' }, lb)))));
  } else {
    const { H, g } = fig.type === 'line' ? lineSvg(fig, labels) : fig.type === 'dot' ? dotSvg(fig, labels) : barSvg(fig, labels);
    fEl.append(svg('svg', { role: 'img', 'aria-labelledby': `${id}-title ${id}-desc`, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', focusable: 'false' },
      svg('desc', { id: id + '-desc' }, describe(fig, labels)), g));
  }
  fEl.append(table(fig, labels, titleInfo.text));
  fEl.append(h('p', { class: 'chart__source' }, t('common.source') + ': ', tr(fig.source)));
  return fEl;
}

/** Placeholder art when a project has no figure. */
export function heroArt() {
  return h('img', { src: 'assets/img/hero-signal.svg', alt: '', width: 480, height: 360, decoding: 'async' });
}
