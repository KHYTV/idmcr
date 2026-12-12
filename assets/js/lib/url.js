// URL state: filters in the query string, anchors in the hash (BLUEPRINT D13, D14)
export function getParams() {
  const out = {};
  new URLSearchParams(location.search).forEach((v, k) => { out[k] = v; });
  return out;
}

export function getList(params, key) {
  return (params[key] || '').split(',').map((s) => s.trim()).filter(Boolean);
}

/** Replace filter params (keeps ?lang). push=true adds a history entry. Clears the hash. */
export function setParams(obj, { push = false } = {}) {
  const u = new URL(location.href);
  const keepLang = u.searchParams.get('lang');
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    const val = Array.isArray(v) ? v.join(',') : v;
    if (val !== undefined && val !== null && val !== '' && val !== false) next.set(k, String(val));
  }
  if (keepLang) next.set('lang', keepLang);
  const qs = next.toString();
  const href = u.pathname + (qs ? '?' + qs : '');
  if (href === location.pathname + location.search) return;
  history[push ? 'pushState' : 'replaceState'](null, '', href);
  document.dispatchEvent(new CustomEvent('params:change'));
}

export const projectHref = (id) => 'project.html?id=' + encodeURIComponent(id);
export const newsHref = (id) => 'news-item.html?id=' + encodeURIComponent(id);
export const personHref = (id) => 'people.html#person-' + encodeURIComponent(id);
export const pubHref = (id) => 'publications.html#pub-' + encodeURIComponent(id);
