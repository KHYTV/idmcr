// Client-side search, facets, sorting (BLUEPRINT D12, D15)
export function normalize(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** Collect strings (both languages) from values: strings, numbers, L objects, arrays. */
export function textOf(...vals) {
  const out = [];
  const walk = (v) => {
    if (v == null) return;
    if (typeof v === 'string' || typeof v === 'number') out.push(String(v));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (typeof v === 'object') Object.values(v).forEach(walk);
  };
  vals.forEach(walk);
  return normalize(out.join(' '));
}

/** Attach a hidden _search string to every item. */
export function buildIndex(items, fn) { items.forEach((it) => { if (it._search === undefined) it._search = fn(it); }); return items; }

export function tokenize(q) {
  const tokens = [];
  const re = /"([^"]+)"|(\S+)/g;
  let m;
  const s = normalize(q);
  while ((m = re.exec(s))) tokens.push(m[1] || m[2]);
  return tokens;
}

export function matches(item, tokens) { return tokens.every((tk) => item._search.includes(tk)); }

/**
 * facets: [{ key, values: item => string[] }]
 * state:  { key: Set<string> }
 * Returns items passing the query and every facet except `except`.
 */
export function filterItems(items, facets, state, tokens, except = null) {
  return items.filter((it) => {
    if (tokens.length && !matches(it, tokens)) return false;
    for (const f of facets) {
      if (f.key === except) continue;
      const sel = state[f.key];
      if (!sel || !sel.size) continue;
      const vals = f.values(it);
      if (!vals.some((v) => sel.has(String(v)))) return false;
    }
    return true;
  });
}

/** Counts per value for facet `key`, computed with all other facets applied. */
export function facetCounts(items, facets, state, tokens, key) {
  const f = facets.find((x) => x.key === key);
  const counts = new Map();
  filterItems(items, facets, state, tokens, key).forEach((it) => {
    new Set(f.values(it).map(String)).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  });
  return counts;
}

export const byDateDesc = (get) => (a, b) => String(get(b) || '').localeCompare(String(get(a) || ''));
