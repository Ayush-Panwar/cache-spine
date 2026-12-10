'use strict';
// The reference answer of the fifteen-minute rep is this stage's LeveledCache plus
// the edits below, and nothing else. Run from the stage root:
//
//   node lab/u11/drill/make-reference.js
//
// It writes lab/u11/drill/reference/services/LeveledCache.java, which absorb.sh lays
// over a copy of the stage when run-all.sh grades the reference.
const fs = require('fs');
const path = require('path');

const from = path.join(__dirname, '..', '..', '..', 'services', 'LeveledCache.java');
const to = path.join(__dirname, 'reference', 'services', 'LeveledCache.java');
let text = fs.readFileSync(from, 'utf8');

function swap(was, now, what) {
  const at = text.indexOf(was);
  if (at < 0 || text.indexOf(was, at + 1) >= 0) {
    throw new Error('not found exactly once: ' + what);
  }
  text = text.slice(0, at) + now + text.slice(at + was.length);
}

// 1. the number of levels allowed can now change
swap('    private final int maxLevels;\n', '    private int maxLevels;\n', 'the field');

// 2. the two new operations, before the read-only methods
swap('    public int levels() {\n', [
  '    /**',
  '     * One more level at the bottom, now, whatever the limit was. Returns how many',
  '     * levels there are.',
  '     */',
  '    public int grow() {',
  '        lock.lock();',
  '        try {',
  '            addLevel();',
  '            if (maxLevels < levels.size()) maxLevels = levels.size();',
  '            return levels.size();',
  '        } finally {',
  '            lock.unlock();',
  '            deliver();',
  '        }',
  '    }',
  '',
  '    /**',
  '     * The bottom level goes. Its entries leave the levels, and each is told as an',
  '     * eviction. The cache does not grow back by itself. The last level stays.',
  '     */',
  '    public int shrink() {',
  '        lock.lock();',
  '        try {',
  '            if (levels.size() == 1) {',
  '                throw new IllegalStateException("the last level stays");',
  '            }',
  '            int last = levels.size() - 1;',
  '            for (K key : levels.get(last).keys()) {',
  '                // an earlier one may have taken it along, as its dependent',
  '                if (!levels.get(last).containsKey(key)) continue;',
  '                RemovalEvent<K, V> gone = take(key, last);',
  '                exited(new RemovalEvent<>(gone.key, gone.value,',
  '                        RemovalCause.EVICTED, gone.expiresAt));',
  '            }',
  '            levels.remove(last);',
  '            stats.remove(last);',
  '            maxLevels = levels.size();',
  '            return levels.size();',
  '        } finally {',
  '            lock.unlock();',
  '            deliver();',
  '        }',
  '    }',
  '',
  '    public int levels() {',
  '',
].join('\n'), 'levels()');

fs.mkdirSync(path.dirname(to), { recursive: true });
fs.writeFileSync(to, text);
console.log('wrote ' + path.relative(process.cwd(), to));
