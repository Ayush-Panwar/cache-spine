// delta.js: live question-bank rows whose question TEXT is absent from the frozen snapshot
// and that mention a cache-family term. Row ids are not stable, so the match is by text.
//
//   node research/delta.js            writes research/delta-rows.tsv and research/delta-counts.txt
//
// Text key: column 3 (question), lower-cased, every run of non-alphanumerics collapsed to one space.
// JavaScript's \b is a true word boundary (the awk \b trap of the playbook, section 1a, does not apply),
// and every pattern is inlined at its use site (section 1c). Positive controls are run and printed.
const fs = require('fs');
const readline = require('readline');
const path = require('path');

const SNAP = 'D:/LLD-trial/cache3/research/bank/corpus-snapshot-2026-09-16.tsv';
const LIVE = 'D:/LLD/career-switch-archive/24a-question-bank-dataset.tsv';
const OUT = path.join(__dirname, 'delta-rows.tsv');
const COUNTS = path.join(__dirname, 'delta-counts.txt');

const key = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// One family pattern per line; a row is kept when ANY matches.
const FAMILY = {
  cache: /\bcach(e|es|ed|ing)\b/i,
  lru_lfu_mru: /\b(lru|lfu|mru)\b|least[- ]recently|least[- ]frequently|most[- ]recently[- ]used/i,
  evict: /\bevict/i,
  ttl: /\bttl\b|time[- ]to[- ]live|\bexpir(y|e|es|ed|ing|ation)\b/i,
  kv: /key[- ]?value|\bkv[- ]?store\b|in[- ]memory (db|database|data ?store|store)/i,
  redis: /\bredis\b/i,
  memcache: /memcache/i,
};

async function scan(file, onRow) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  let n = 0;
  for await (const line of rl) {
    n++;
    if (n === 1) continue; // header
    onRow(line.split('\t'), line);
  }
  return n - 1;
}

(async () => {
  const snapKeys = new Set();
  let snapFamily = 0, snapJava = 0;
  const snapRows = await scan(SNAP, (c) => {
    const q = c[2] || '';
    snapKeys.add(key(q));
    if (/\bjava\b/i.test(q)) snapJava++;
    for (const f in FAMILY) if (FAMILY[f].test(q)) { snapFamily++; break; }
  });

  const seen = new Map(); // text key -> first row kept
  const perFamily = {}; for (const f in FAMILY) perFamily[f] = 0;
  let liveFamily = 0, liveJava = 0, newTexts = new Set(), newRows = 0, deltaRows = 0;
  const liveRows = await scan(LIVE, (c) => {
    const q = c[2] || '';
    const k = key(q);
    if (/\bjava\b/i.test(q)) liveJava++;
    const hits = [];
    for (const f in FAMILY) if (FAMILY[f].test(q)) hits.push(f);
    if (hits.length) liveFamily++;
    if (snapKeys.has(k)) return;
    newRows++; newTexts.add(k);
    if (!hits.length) return;
    deltaRows++;
    if (seen.has(k)) { seen.get(k).dup++; return; }
    for (const f of hits) perFamily[f]++;
    seen.set(k, { c, hits, dup: 0 });
  });

  const head = 'n\tfamilies\tdup_rows\tcategory\tcompany\tdate_raw\tdate_ym\tround\toutcome\tlevel\tsource_url\tquestion\n';
  let i = 0, body = '';
  for (const { c, hits, dup } of seen.values()) {
    i++;
    body += [i, hits.join(','), dup, c[1], c[3], c[5], c[6], c[10], c[11], c[12], c[13], c[2]].join('\t') + '\n';
  }
  fs.writeFileSync(OUT, head + body);

  // Controls.
  const msKey = [...seen.keys()].filter((k) => /topological/.test(k) && /lru/.test(k));
  const oldInDelta = [...seen.keys()].filter((k) => snapKeys.has(k)).length;
  const lines = [
    `snapshot rows            ${snapRows}`,
    `live rows                ${liveRows}`,
    `snapshot distinct texts  ${snapKeys.size}`,
    `live rows with a text absent from the snapshot      ${newRows}`,
    `  distinct new texts                                ${newTexts.size}`,
    `  of those rows, cache-family mentions              ${deltaRows}`,
    `  distinct cache-family delta texts (delta-rows.tsv) ${seen.size}`,
    ...Object.keys(perFamily).map((f) => `    family ${f.padEnd(12)} ${perFamily[f]}`),
    `CONTROL 1 (positive, same matcher): rows with \\bjava\\b   snapshot ${snapJava}   live ${liveJava}`,
    `CONTROL 2 (positive, family matcher): family rows       snapshot ${snapFamily}   live ${liveFamily}`,
    `CONTROL 3 (known new row): delta texts with "lru" and "topological"  ${msKey.length}  (must be >= 1)`,
    `CONTROL 4 (negative): delta texts that ARE in the snapshot          ${oldInDelta}  (must be 0)`,
  ];
  fs.writeFileSync(COUNTS, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
})();
