// Module entry (BLUEPRINT §5.2): i18n → layout → page module.
import { initI18n, onLangChange } from './lib/i18n.js';
import { renderLayout } from './lib/layout.js';
import { getParams } from './lib/url.js';

const MODULES = { privacy: 'static', accessibility: 'static' };
const page = document.body.dataset.page;
const root = document.getElementById('app');

initI18n();

async function start() {
  const layoutDone = renderLayout().catch((e) => console.error('[layout]', e));
  let mod = null;
  try {
    mod = await import('./pages/' + (MODULES[page] || page) + '.js');
  } catch (e) { console.error('[boot] page module failed', e); }
  const ctx = { page, root, params: getParams() };
  // Header/footer first so in-page anchors and focus land in their final position.
  await layoutDone;
  if (mod && root) await mod.render(ctx);
  document.documentElement.classList.remove('i18n-pending');

  onLangChange(async () => {
    await renderLayout();
    if (mod && root) { ctx.params = getParams(); await mod.render(ctx); }
  });
  // Back/forward restores filter state; hash-only changes are handled by the page itself.
  let lastSearch = location.search;
  document.addEventListener('params:change', () => { lastSearch = location.search; });
  addEventListener('popstate', () => {
    if (location.search === lastSearch) return;
    lastSearch = location.search;
    if (mod && root) { ctx.params = getParams(); mod.render(ctx); }
  });
  // Print: expand all disclosures (BLUEPRINT §8.1)
  addEventListener('beforeprint', () => document.querySelectorAll('details:not([open])').forEach((d) => { d.dataset.printOpened = '1'; d.open = true; }));
  addEventListener('afterprint', () => document.querySelectorAll('details[data-print-opened]').forEach((d) => { d.open = false; delete d.dataset.printOpened; }));
}

start();
