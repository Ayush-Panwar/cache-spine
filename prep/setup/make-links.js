// setup/make-links.js: writes prep/plan/links.tsv: which pages of the earlier prep (cache3) each
// spine unit links to for depth. start.sh prints those pages' section ids, so the c3() helper can
// be filled without opening them.   node prep/setup/make-links.js
const fs = require('fs');
const path = require('path');
const L = {
  u01: 'u01 u02 u03 u04 u05 u10',
  u02: 'u05 u06 u08 u09 u11 u12 u13 u14 u17 u18 u41',
  u03: 'u19 u20 u21 u38',
  u04: 'u25 u26 u27 u28 u38',
  u05: 'u23 u24',
  u06: 'u22 u45',
  u07: 'u29 u30 u39',
  u08: 'u31 u32 u33 u34',
  u09: 'u34',
  u10: 'u34 u07',
  u11: 'u35 u40',
  u12: 'u07 u15 u16 u45',
  u13: 'u07 u36 u37 u41 u42',
  u21: 'u26 u33',
  u22: 'u24',
  u23: 'u32 u35',
  u14: 'u46',
  u15: 'u04 u23',
  u16: 'u45 u19 u21 u02',
  u17: 'u10 u47 u44',
  u18: 'u42 u44',
  u19: 'u48 u34',
  u24: 'u43 u49',
};
const rows = Object.entries(L).map(([u, list]) => u + '\t' + list);
fs.writeFileSync(path.resolve(__dirname, '..', 'plan', 'links.tsv'),
  'unit\tpages of the earlier prep to link for depth\n' + rows.join('\n') + '\n');
console.log('links.tsv: ' + rows.length + ' rows');
