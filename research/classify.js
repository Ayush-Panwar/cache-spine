// classify.js: label every row of delta-rows.tsv, after all 505 were read by the planning session.
//   A  a cache / key-value prompt with clauses worth keeping line by line (hand list, from the read)
//   B  a bare "implement / design an LRU / LFU / a cache" with no further clause (by rule, below)
//   C  an incidental mention: caching inside another system's design, Redis as a tool, an OA link
//      that "expires", a sibling DSA problem
//   node research/classify.js      writes research/delta-classified.tsv and prints the counts
const fs = require('fs');
const path = require('path');
const rows = fs.readFileSync(path.join(__dirname, 'delta-rows.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));

const A = new Set(`2 8 12 16 17 23 27 31 37 38 44 45 49 60 69 101 108 110 115 119 125 126 140 142 143 144 146 147 150 153
155 169 172 176 185 187 189 191 193 194 195 198 199 208 213 225 226 227 228 237 238 244 257 266 282 283 287 290 295 297 298
299 301 306 311 313 316 320 329 330 331 338 341 343 352 354 356 364 372 378 380 383 386 393 401 402 403 405 406 412 413 414
416 422 423 424 427 431 432 433 434 435 436 437 438 439 440 443 446 450 452 453 454 455 457 460 461 462 464 465 472 475 476
485 486 490 491 492 494 501`.split(/\s+/).map(Number));

const bare = /\b(lru|lfu)\b|least[- ]recently|least[- ]frequently|(implement|implementation for|design|designing|write|build|code|create)( a| an| the)? (\w+ )?cach(e|ing)\b|cache (design|system|object|implementation)\b|question about a cache|caching algorithm/i;

const count = { A: 0, B: 0, C: 0 };
let out = 'n\tclass\tcompany\tdate_ym\tcategory\tfamilies\tquestion_first_160\n';
for (const r of rows) {
  const n = +r[0];
  const cls = A.has(n) ? 'A' : bare.test(r[11]) ? 'B' : 'C';
  count[cls]++;
  out += [n, cls, r[4], r[6], r[3], r[1], r[11].slice(0, 160)].join('\t') + '\n';
}
fs.writeFileSync(path.join(__dirname, 'delta-classified.tsv'), out);
const control = rows.filter((r) => /topological/i.test(r[11]) && +r[0] === 142).length;
console.log(`rows ${rows.length}   A ${count.A}   B ${count.B}   C ${count.C}`);
console.log(`CONTROL (row 142 is the Microsoft topological-sort row and is class A): ${control === 1 && A.has(142) ? 'ok' : 'FAILED'}`);
console.log(`CONTROL (hand list size ${A.size} equals class A count ${count.A}): ${A.size === count.A ? 'ok' : 'FAILED'}`);
