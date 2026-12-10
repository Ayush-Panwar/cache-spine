'use strict';
// A small HTML parser for the pages this generator writes (well-formed, lower-case tags, quoted attributes).
// Builds a tree of {tag, attrs, children, parent} and text nodes {text, parent}. Used by every gate so the
// gates read the ARTIFACT, never the lesson source.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'use', 'stop']);
const RAW = new Set(['script', 'style']);

function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null };
  let cur = root, i = 0;
  const N = html.length;
  while (i < N) {
    if (html[i] === '<') {
      if (html.startsWith('<!--', i)) { const j = html.indexOf('-->', i); i = j < 0 ? N : j + 3; continue; }
      if (html.startsWith('<!', i)) { const j = html.indexOf('>', i); i = j < 0 ? N : j + 1; continue; }
      if (html[i + 1] === '/') { const j = html.indexOf('>', i); const tag = html.slice(i + 2, j).trim().toLowerCase(); let c = cur; while (c && c.tag !== tag) c = c.parent; if (c) cur = c.parent || root; i = j + 1; continue; }
      const j = findTagEnd(html, i);
      const inner = html.slice(i + 1, j);
      const m = inner.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
      if (!m) { i = j + 1; continue; }
      const tag = m[1].toLowerCase();
      const attrs = {};
      const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
      let a; const rest = inner.slice(m[0].length);
      while ((a = re.exec(rest))) attrs[a[1].toLowerCase()] = a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : a[5] !== undefined ? a[5] : '';
      const selfClose = inner.endsWith('/');
      const node = { tag, attrs, children: [], parent: cur };
      cur.children.push(node);
      i = j + 1;
      if (RAW.has(tag)) { const close = html.indexOf(`</${tag}>`, i); const txt = html.slice(i, close < 0 ? N : close); node.children.push({ text: txt, parent: node, raw: true }); i = close < 0 ? N : close + tag.length + 3; continue; }
      if (!VOID.has(tag) && !selfClose) cur = node;
      continue;
    }
    let j = html.indexOf('<', i); if (j < 0) j = N;
    const text = html.slice(i, j);
    if (text.length) cur.children.push({ text: decode(text), parent: cur });
    i = j;
  }
  return root;
}
function findTagEnd(html, i) { let q = null; for (let j = i + 1; j < html.length; j++) { const c = html[j]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') return j; } return html.length; }
function decode(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'); }

// walk in document order
function* walk(node) { yield node; if (node.children) for (const c of node.children) yield* walk(c); }
function isEl(n) { return !!n.tag; }
function hasClass(n, c) { return isEl(n) && (n.attrs.class || '').split(/\s+/).includes(c); }
function closest(n, pred) { let c = n; while (c) { if (isEl(c) && pred(c)) return c; c = c.parent; } return null; }
function text(n) { if (!isEl(n)) return n.text || ''; if (n.raw) return ''; return n.children.map(text).join(''); }
function find(root, pred) { const out = []; for (const n of walk(root)) if (isEl(n) && pred(n)) out.push(n); return out; }
function byTag(root, tag) { return find(root, n => n.tag === tag); }
function byClass(root, c) { return find(root, n => hasClass(n, c)); }

module.exports = { parse, walk, isEl, hasClass, closest, text, find, byTag, byClass };
