'use strict';
// The unit list, read from the plan, so the pages and the plan cannot drift apart.
// A unit is "built" when lessons/<id>.js exists; nothing here says so.
const fs = require('fs');
const path = require('path');

const TSV = path.resolve(__dirname, '..', 'plan', 'units.tsv');

module.exports = fs.readFileSync(TSV, 'utf8')
  .replace(/\r/g, '')
  .split('\n')
  .slice(1)
  .filter(Boolean)
  .map((line, i) => {
    const [id, title, stage, read, rep, total, teaches] = line.split('\t');
    return {
      id,
      n: i + 1,
      title,
      stage: stage === '-' ? null : stage,
      est: { read: +read, rep: +rep },
      total: +total,
      teaches,
    };
  });
