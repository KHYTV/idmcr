// Data loading (BLUEPRINT §5.2). JSON files in data/, resolved relative to this module.
import { isDev } from './config.js';

export class DataError extends Error {
  constructor(name, cause) { super('Failed to load data/' + name + '.json'); this.name = 'DataError'; this.file = name; this.cause = cause; }
}

const cache = new Map();

export function dataUrl(name) { return new URL('../../../data/' + name + '.json', import.meta.url).href; }

function loadOne(name) {
  if (!cache.has(name)) {
    const p = fetch(dataUrl(name), { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new DataError(name); return r.json(); })
      .catch((e) => { cache.delete(name); throw e instanceof DataError ? e : new DataError(name, e); });
    cache.set(name, p);
  }
  return cache.get(name);
}

/** loadData('people','areas') → { people:[...], peopleById:Map, areas:[...], areasById:Map }. site/menu return objects. */
export async function loadData(...names) {
  const results = await Promise.all(names.map(loadOne));
  const out = {};
  names.forEach((n, i) => {
    const d = results[i];
    if (Array.isArray(d.items)) {
      out[n] = d.items;
      out[n + 'ById'] = new Map(d.items.map((x) => [x.id, x]));
    } else out[n] = d;
  });
  return out;
}

/** Resolve a list of ids against a Map, skipping unknown ids (dev warning only). */
export function resolve(ids, map, label = '') {
  return (ids || []).map((id) => {
    const v = map.get(id);
    if (!v && isDev()) console.warn('[data] unknown ' + label + ' id:', id);
    return v;
  }).filter(Boolean);
}

function localDay(s) { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }

/** Opportunity is open: open===true AND opens<=today (or null) AND closes>=today (or null). BLUEPRINT §6.10 */
export function isOpen(o, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (o.open !== true) return false;
  if (o.opens && localDay(o.opens) > today) return false;
  if (o.closes && localDay(o.closes) < today) return false;
  return true;
}

/** Days from today until a YYYY-MM-DD date (negative if past). */
export function daysUntil(s, now = new Date()) {
  const d = localDay(s); if (!d) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((d - today) / 86400000);
}
