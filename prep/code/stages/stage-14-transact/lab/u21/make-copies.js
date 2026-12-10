'use strict';
// One-time: makes the step copies of the cache from stage thirteen's files.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const prev = path.resolve(here, '../../../../../../design/stages/stage-13-assembly/services');
const read = f => fs.readFileSync(path.join(prev, f), 'utf8');
const put = (step, f, text) => {
  fs.mkdirSync(path.join(here, 'steps', step), { recursive: true });
  fs.writeFileSync(path.join(here, 'steps', step, f), text);
};
const pkg = (text, step, imports) => {
  if (!text.includes('package services;')) throw new Error('no package line');
  return text.replace('package services;',
    `package lab.u21.steps.${step};` + (imports ? '\n\n' + imports.join('\n') : ''));
};
const atEnd = (text, block) => {
  const i = text.lastIndexOf('}');
  return text.slice(0, i) + block + '}\n';
};
const once = (text, find, repl) => {
  if (text.split(find).length !== 2) throw new Error('not exactly once: ' + find);
  return text.replace(find, repl);
};

const cache = read('Cache.java');
const builder = read('CacheBuilder.java');
const loop = read('CommandLoop.java');

put('s1', 'Cache.java', pkg(cache, 's1'));
put('s1', 'CacheBuilder.java', pkg(builder, 's1'));
put('s1', 'CommandLoop.java', pkg(loop, 's1'));

const NOROOM = `                if (!write(node)) {
                    throw new IllegalStateException("no room for " + key
                            + ": a bounded cache refused part of a write-set");
                }
`;

const S3 = `
    // ---- write-sets ----

    /**
     * Apply a whole write-set under the one lock: nobody else sees half of it.
     */
    public void applyAll(WriteLayer<K, V> set) {
        Map<K, Node<K, V>> fresh = new LinkedHashMap<>();
        for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
            if (!e.getValue().isDelete()) {
                fresh.put(e.getKey(), newNode(e.getKey(), e.getValue().value,
                        e.getValue().ttl));
            }
        }
        lock.lock();
        try {
            for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
                K key = e.getKey();
                if (e.getValue().isDelete()) {
                    erase(key);
                    continue;
                }
                Node<K, V> node = fresh.get(key);
${NOROOM}            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`;
put('s3', 'Cache.java', atEnd(pkg(cache, 's3', ['import java.util.LinkedHashMap;',
  'import lab.u21.steps.s2.Write;', 'import lab.u21.steps.s2.WriteLayer;']), S3));
put('s3', 'CacheBuilder.java', pkg(builder, 's3'));

const CLOCK = `
    // ---- write-sets ----

    public Clock clock() {
        return clock;
    }
`;
const fresh4 = `        Map<K, Node<K, V>> fresh = new LinkedHashMap<>();
        for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
            if (!e.getValue().isDelete()) {
                fresh.put(e.getKey(), newNode(e.getKey(), e.getValue().value,
                        NO_TTL));
            }
        }
        lock.lock();
        try {
`;
const loop4 = `            long now = clock.now();
            for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
                K key = e.getKey();
                Write<V> write = e.getValue();
                if (write.isDelete() || write.expiresAt <= now) {
                    erase(key);
                    continue;
                }
                Node<K, V> node = fresh.get(key);
                node.ttl = write.expiresAt == NEVER ? NO_TTL
                        : write.expiresAt - now;
${NOROOM}            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`;
const S4 = CLOCK + `
    /**
     * Apply a whole write-set under the one lock: nobody else sees half of it.
     * A write carries the tick it expires at; one already past is a delete.
     */
    public void applyAll(WriteLayer<K, V> set) {
` + fresh4 + loop4;
put('s4', 'Cache.java', atEnd(pkg(cache, 's4', ['import java.util.LinkedHashMap;',
  'import models.Write;']), S4));
put('s4', 'CacheBuilder.java', pkg(builder, 's4'));

const S5 = CLOCK + `
    /**
     * The number of the write that made this key's value; 0 if the key has no live
     * value.
     */
    public long version(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node == null || node.absent ? 0 : node.version;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * Apply a whole write-set, or none of it, under the one lock. First every key
     * the set saw is checked against its version now; one difference refuses the
     * set with nothing changed.
     */
    public void applyAll(WriteLayer<K, V> set) {
` + fresh4 + `            for (Map.Entry<K, Long> saw : set.seen().entrySet()) {
                Node<K, V> node = find(saw.getKey());
                long current = node == null || node.absent ? 0 : node.version;
                if (current != saw.getValue()) {
                    throw new ConflictException(saw.getKey());
                }
            }
` + loop4;
let c5 = atEnd(pkg(cache, 's5', ['import java.util.LinkedHashMap;',
  'import models.ConflictException;', 'import models.Write;']), S5);
c5 = once(c5, '    private final boolean pinning;\n',
  '    private final boolean pinning;\n    private long seq;\n');
c5 = once(c5, '        if (fresh.dirty) writes.add(new StoreWrite<>(key, value, node));\n',
  '        if (fresh.dirty) writes.add(new StoreWrite<>(key, value, node));\n'
  + '        node.version = ++seq;\n');
put('s5', 'Cache.java', c5);
put('s5', 'CacheBuilder.java', pkg(builder, 's5'));
console.log('made the step copies');
