// Citation generation: APA 7-style text and BibTeX (BLUEPRINT D20)
function personName(a, peopleById, lang) {
  if (a.person) { const p = peopleById.get(a.person); return p ? (p.name[lang] || p.name.ko) : a.person; }
  return plain(a.name, lang);
}

function joinApa(names) {
  if (names.length <= 1) return names.join('');
  if (names.length === 2) return names[0] + ', & ' + names[1];
  return names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
}

const plain = (L, lang) => (L == null ? '' : typeof L === 'string' ? L : (L[lang] || L.ko || L.en || ''));

/** APA-style reference string for a publication. */
export function apa(pub, peopleById, lang) {
  const authors = joinApa((pub.authors || []).map((a) => personName(a, peopleById, pub.lang === 'en' ? 'en' : lang)));
  const title = plain(pub.title, pub.lang === 'en' ? 'en' : lang);
  const venue = plain(pub.venue, lang);
  let s = `${authors} (${pub.year}). ${title.replace(/\.$/, '')}.`;
  if (venue) {
    s += ` ${venue}`;
    if (pub.volume) s += `, ${pub.volume}`;
    if (pub.issue) s += `(${pub.issue})`;
    if (pub.pages) s += `, ${pub.pages}`;
    s += '.';
  }
  if (pub.doi) s += ` https://doi.org/${pub.doi}`;
  else if (pub.url) s += ` ${pub.url}`;
  return s;
}

const BIB_TYPE = { journal: 'article', conference: 'inproceedings', preprint: 'misc', report: 'techreport', book: 'book', chapter: 'incollection' };
const VENUE_FIELD = { journal: 'journal', conference: 'booktitle', chapter: 'booktitle', report: 'institution', book: 'publisher', preprint: 'howpublished' };
const esc = (s) => String(s).replace(/[{}]/g, '');

/** BibTeX entry. Uses bibtexOverride when provided. Names use English forms (ASCII-friendly). */
export function bibtex(pub, peopleById) {
  if (pub.bibtexOverride) return pub.bibtexOverride;
  const key = pub.id.replace(/-/g, '_');
  const fields = [];
  fields.push(['title', esc(plain(pub.title, pub.lang === 'ko' ? 'ko' : 'en'))]);
  fields.push(['author', (pub.authors || []).map((a) => esc(personName(a, peopleById, 'en'))).join(' and ')]);
  fields.push(['year', String(pub.year)]);
  const venue = plain(pub.venue, 'en');
  if (venue) fields.push([VENUE_FIELD[pub.type] || 'howpublished', esc(venue)]);
  if (pub.volume) fields.push(['volume', pub.volume]);
  if (pub.issue) fields.push(['number', pub.issue]);
  if (pub.pages) fields.push(['pages', pub.pages.replace(/-/g, '--')]);
  if (pub.doi) fields.push(['doi', pub.doi]);
  if (pub.url) fields.push(['url', pub.url]);
  return `@${BIB_TYPE[pub.type] || 'misc'}{${key},\n` + fields.map(([k, v]) => `  ${k} = {${v}}`).join(',\n') + '\n}';
}

/** Tool citations: treated as software/dataset entries. */
export function toolApa(tool, peopleById, lang) {
  const names = joinApa((tool.maintainers || []).map((id) => personName({ person: id }, peopleById, lang)));
  const year = String(tool.released || '').slice(0, 4);
  let s = `${names} (${year}). ${plain(tool.name, lang)} (Version ${tool.version}) [${tool.kind}].`;
  if (tool.doi) s += ` https://doi.org/${tool.doi}`;
  return s;
}

export function toolBibtex(tool, peopleById) {
  const fields = [
    ['title', esc(plain(tool.name, 'en'))],
    ['author', (tool.maintainers || []).map((id) => esc(personName({ person: id }, peopleById, 'en'))).join(' and ')],
    ['year', String(tool.released || '').slice(0, 4)],
    ['version', tool.version || '']
  ];
  if (tool.doi) fields.push(['doi', tool.doi]);
  return `@misc{${tool.id.replace(/-/g, '_')},\n` + fields.filter((f) => f[1]).map(([k, v]) => `  ${k} = {${v}}`).join(',\n') + '\n}';
}
