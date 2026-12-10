'use strict';
// Builds the term ledger FROM THE PAGES and finds terms used before they are taught.
// A term is taught by <dfn data-term="x">. The watchlist (terms.js) plus every dfn found is what we look for.
// Navigation, titles, the rail, the pager and the terms page are not "use": a unit title in the rail may name a
// term the page has not taught yet.
const H = require('./htmlparse');
const T = require('../terms');

// <pre> holds a source file or a program's output, not the prose of the page: a word
// inside the code being taught is not a use of that word before it is taught. Inline
// <code> IS prose, so it is not skipped.
// <h2> is a section's own question — "What is a cache?" — and .lede is the page's
// opening summary. Both stand in front of the teaching by construction, and neither
// asks the reader to already understand the word: naming the subject is not using it.
const SKIP = new Set(['script', 'style', 'title', 'h1', 'h2', 'svg', 'dfn', 'pre']);
const SKIP_CLASS = ['rail', 'top', 'pager', 'units', 'toc', 'strip', 'crumb', 'src',
  'lede'];
function skipped(n) { return H.closest(n, e => SKIP.has(e.tag) || SKIP_CLASS.some(c => H.hasClass(e, c))) !== null; }

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function matcher(term) { const b = /^[A-Za-z0-9]/.test(term) ? '(?<![A-Za-z0-9_])' : '', e = /[A-Za-z0-9)]$/.test(term) ? '(?![A-Za-z0-9_])' : ''; return new RegExp(b + escapeRe(term) + e); }

// pages: [{id, html}] in reading order. Returns {ledger:[{term,page,section,where}], defects:[{term,page,section,context}]}
function scan(pages) {
  const trees = pages.map(p => ({ id: p.id, root: H.parse(p.html) }));
  const terms = new Set(T.watch);
  for (const t of trees) for (const d of H.byTag(t.root, 'dfn')) if (d.attrs['data-term']) terms.add(d.attrs['data-term']);
  const baseline = new Set(T.baseline);
  const watch = [...terms].filter(x => !baseline.has(x)).map(x => ({ term: x, re: matcher(x) }));
  const taught = new Map();   // term -> {page, section, where}
  const ledger = [], defects = [];
  for (const t of trees) {
    // The start page and the words page orient the reader; they come before every unit,
    // so they cannot point forward, and naming the problem on them is not teaching it.
    if (t.id === 'terms' || t.id === 'index') continue;
    const h1 = H.byTag(t.root, 'h1')[0];
    const pageTitle = h1 ? H.text(h1).trim() : t.id;
    for (const n of H.walk(t.root)) {
      if (H.isEl(n)) {
        if (n.tag === 'dfn' && n.attrs['data-term']) {
          const term = n.attrs['data-term'];
          if (!taught.has(term)) {
            const sec = H.closest(n, e => e.tag === 'section');
            const h2 = sec ? H.byTag(sec, 'h2')[0] : null;
            const where = `${pageTitle}${h2 ? ' · ' + H.text(h2).trim() : ''}`;
            taught.set(term, { page: t.id, section: sec ? sec.attrs.id : 'top', where });
            ledger.push({ term, page: t.id, section: sec ? sec.attrs.id : 'top', where });
          }
        }
        continue;
      }
      if (n.raw || skipped(n)) continue;
      const txt = n.text; if (!txt.trim()) continue;
      for (const w of watch) {
        if (taught.has(w.term)) continue;
        if (w.re.test(txt)) {
          const sec = H.closest(n, e => e.tag === 'section');
          defects.push({ term: w.term, page: t.id, section: sec ? sec.attrs.id : 'top', context: txt.trim().slice(0, 90) });
        }
      }
    }
  }
  return { ledger, defects };
}
module.exports = { scan };
