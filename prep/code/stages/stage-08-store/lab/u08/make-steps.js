'use strict';
// Writes lab/u08/steps/s2..s7/Cache.java, each as the step before it plus that
// step's edits. s1 is unit seven's cache with its package line changed. The last
// step must come out as services/Cache.java (package line aside); run-all.sh
// checks that with diff. Run from the stage root:  node lab/u08/make-steps.js
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'steps');
const read = no => fs.readFileSync(path.join(dir, 's' + no, 'Cache.java'), 'utf8')
  .replace(/\r\n/g, '\n');

function apply(text, edits, step) {
  for (const [find, put] of edits) {
    const at = text.indexOf(find);
    if (at < 0) throw new Error(`step ${step}: not found:\n${find}`);
    if (text.indexOf(find, at + 1) >= 0) {
      throw new Error(`step ${step}: found twice:\n${find}`);
    }
    text = text.replace(find, () => put);
  }
  return text;
}

const PUT_7 = `        Node<K, V> fresh = newNode(key, value, ttl);
        lock.lock();
        try {
            write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`;
const PUT_2 = `        Node<K, V> fresh = newNode(key, value, ttl);
        boolean stored;
        lock.lock();
        try {
            stored = write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        if (stored) toStore(key, value);
    }
`;
const REMOVE_7 = `    public V remove(K key) {
        lock.lock();
        try {
            return erase(key);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`;
const REMOVE_2 = `    public V remove(K key) {
        V old;
        lock.lock();
        try {
            old = erase(key);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        toStore(key, null);
        return old;
    }
`;
const TO_STORE = `    // ---- the store behind ----

    /**
     * Tell the store what the cache just did. Called after the lock is released:
     * the store is slow, and it is not the cache's code.
     */
    private void toStore(K key, V value) {
        if (store == null) return;
        try {
            if (value == null) {
                store.delete(key);
            } else {
                store.write(key, value);
            }
        } catch (Exception failure) {
            throw new IllegalStateException("the store refused " + key, failure);
        }
    }

`;
const FLUSH_DOC_3 = `    /**
     * Empty the write queue into the store, in the order the cache made the writes.
     * One flusher at
     * a time, so the store sees that order. The cache's lock is taken only to look
     * at the queue,
     * never across a call to the store.
     */
`;
const FLUSH_DOC_7 = `    /**
     * Empty the write queue into the store, in the order the cache made the writes.
     * One flusher at
     * a time, so the store sees that order. The cache's lock is taken only to look
     * at the queue,
     * never across a call to the store. A write the store refuses takes its entry
     * out of the cache.
     */
`;
const FLUSH_MID_3 = `                if (next == null) return;
                try {
                    if (next.value == null) {
                        store.delete(next.key);
                    } else {
                        store.write(next.key, next.value);
                    }
                } catch (Exception failure) {
                    throw new IllegalStateException("the store refused " + next.key,
                            failure);
                }
                lock.lock();
                try {
                    writes.poll();
                } finally {
                    lock.unlock();
                }
            }
`;
const FLUSH_MID_5 = FLUSH_MID_3.replace(`                    writes.poll();
`, `                    writes.poll();
                    Node<K, V> node = next.node;
                    boolean current = node != null && map.get(next.key) == node
                            && node.value == next.value;
                    if (current) node.dirty = false;
`);
const FLUSH_MID_7 = `                if (next == null) return;
                Exception failure = null;
                try {
                    if (next.value == null) {
                        store.delete(next.key);
                    } else {
                        store.write(next.key, next.value);
                    }
                } catch (Exception thrown) {
                    failure = thrown;
                }
                lock.lock();
                try {
                    writes.poll();
                    Node<K, V> node = next.node;
                    boolean current = node != null && map.get(next.key) == node
                            && node.value == next.value;
                    if (current) node.dirty = false;
                    if (failure != null) stats.storeFailures++;
                    if (failure != null && current) {
                        exit(node, RemovalCause.INVALIDATED);
                    }
                } finally {
                    lock.unlock();
                }
                if (failure != null) {
                    deliver();
                    throw new IllegalStateException("the store refused " + next.key,
                            failure);
                }
            }
`;
const FLUSH_3 = `    // ---- the store behind ----

${FLUSH_DOC_3}    public void flush() {
        if (store == null) return;
        flushLock.lock();
        try {
            while (true) {
                StoreWrite<K, V> next;
                lock.lock();
                try {
                    next = writes.peek();
                } finally {
                    lock.unlock();
                }
${FLUSH_MID_3}        } finally {
            flushLock.unlock();
        }
    }

`;
const WANTED_4 = `    private boolean flushWanted() {
        if (store == null) return false;
        lock.lock();
        try {
            return !writes.isEmpty() && writePolicy.flushNow(writes.size());
        } finally {
            lock.unlock();
        }
    }

`;
const QUEUE_3 = `        overtake(key);
        if (store != null && value != null) {
            writes.add(new StoreWrite<>(key, value, null));
        }
        return true;
`;
const INVALIDATE = `    /**
     * Drop the entry from the cache only. The store keeps its row, and the next get
     * reads it again.
     */
    public void invalidate(K key) {
        lock.lock();
        try {
            overtake(key);
            Node<K, V> node = find(key);
            if (node != null) exit(node, RemovalCause.INVALIDATED);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    public void invalidateAll() {
        lock.lock();
        try {
            for (Load<V> load : loads.values()) load.overtaken = true;
            for (Node<K, V> node : new ArrayList<>(map.values())) {
                if (map.get(node.key) == node) exit(node, RemovalCause.INVALIDATED);
            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

`;

const STEPS = {
  // a store behind; a miss reads it; put and remove tell it after unlocking
  2: [
    ['import models.RemovalEvent;\n', 'import models.RemovalEvent;\nimport repository.Store;\n'],
    ['    private final Map<K, Load<V>> loads = new HashMap<>();\n',
      '    private final Map<K, Load<V>> loads = new HashMap<>();\n'
      + '    private final Store<K, V> store;\n'],
    ['        this.loader = b.loader;\n        this.negativeTtl = b.negativeTtl;\n',
      '        this.loader = b.loader != null || b.store == null ? b.loader\n'
      + '                : b.store::read;\n'
      + '        this.negativeTtl = b.negativeTtl;\n'
      + '        this.store = b.store;\n'],
    [PUT_7, PUT_2],
    [REMOVE_7, REMOVE_2],
    ['    public CacheStats stats() {\n', TO_STORE + '    public CacheStats stats() {\n'],
  ],
  // the queue, filled under the lock; one flusher under a second lock
  3: [
    ['import java.util.ArrayList;\n', 'import java.util.ArrayDeque;\nimport java.util.ArrayList;\n'],
    ['import java.util.HashMap;\n', 'import java.util.Deque;\nimport java.util.HashMap;\n'],
    ['import repository.Store;\n', 'import models.StoreWrite;\nimport repository.Store;\n'],
    ['    private final Store<K, V> store;\n',
      '    private final Store<K, V> store;\n'
      + '    private final Deque<StoreWrite<K, V>> writes = new ArrayDeque<>();\n'
      + '    private final ReentrantLock flushLock = new ReentrantLock();\n'],
    [PUT_2, PUT_7],
    [REMOVE_2, REMOVE_7],
    ['        overtake(key);\n        return true;\n', QUEUE_3],
    ['    private V erase(K key) {\n        overtake(key);\n',
      '    private V erase(K key) {\n        overtake(key);\n'
      + '        if (store != null) writes.add(new StoreWrite<>(key, null, null));\n'],
    ['        deliver();\n    }\n\n    private void deliver() {',
      '        deliver();\n        flush();\n    }\n\n    private void deliver() {'],
    [TO_STORE, FLUSH_3],
  ],
  // when the queue is emptied is a policy
  4: [
    ['import strategies.Weigher;\n', 'import strategies.Weigher;\nimport strategies.WritePolicy;\n'],
    ['    private final Store<K, V> store;\n',
      '    private final Store<K, V> store;\n    private final WritePolicy writePolicy;\n'],
    ['        this.store = b.store;\n',
      '        this.store = b.store;\n        this.writePolicy = b.writePolicy;\n'],
    ['        deliver();\n        flush();\n', '        deliver();\n        if (flushWanted()) flush();\n'],
    ['        if (running != null) running.interrupt();\n',
      '        if (running != null) running.interrupt();\n        flush();\n'],
    [FLUSH_DOC_3, WANTED_4 + FLUSH_DOC_3],
    ['            audit.loading.addAll(loads.keySet());\n',
      '            audit.loading.addAll(loads.keySet());\n'
      + '            audit.queued = writes.size();\n'],
  ],
  // an entry knows it is not in the store yet; leaving forces the flush; a read
  // of the store waits for the queue
  5: [
    ['    private final ReentrantLock flushLock = new ReentrantLock();\n',
      '    private final ReentrantLock flushLock = new ReentrantLock();\n'
      + '    private boolean flushDue;\n'],
    ['        if (value != null) node.weight = weigher.weigh(key, value);\n',
      '        if (value != null) node.weight = weigher.weigh(key, value);\n'
      + '        node.dirty = store != null && value != null;\n'],
    ['            node.absent = fresh.absent;\n',
      '            node.absent = fresh.absent;\n'
      + '            node.dirty = node.dirty || fresh.dirty;\n'],
    [QUEUE_3, '        overtake(key);\n'
      + '        if (fresh.dirty) writes.add(new StoreWrite<>(key, value, node));\n'
      + '        return true;\n'],
    ['        weight -= node.weight;\n        overtake(node.key);\n',
      '        weight -= node.weight;\n        overtake(node.key);\n'
      + '        if (node.dirty) flushDue = true;\n'],
    ['        try {\n            value = loader.load(key);\n',
      '        try {\n            flush();\n            value = loader.load(key);\n'],
    ['        fresh.absent = value == null;\n',
      '        fresh.absent = value == null;\n'
      + '        // it came from the store: there is nothing to write back\n'
      + '        fresh.dirty = false;\n'],
    ['            return !writes.isEmpty() && writePolicy.flushNow(writes.size());\n',
      '            return !writes.isEmpty() && (flushDue\n'
      + '                    || writePolicy.flushNow(writes.size()));\n'],
    ['                    next = writes.peek();\n',
      '                    next = writes.peek();\n'
      + '                    if (next == null) flushDue = false;\n'],
    [FLUSH_MID_3, FLUSH_MID_5],
    ['                audit.weights.put(node.key, node.weight);\n',
      '                audit.weights.put(node.key, node.weight);\n'
      + '                if (node.dirty) audit.dirty.add(node.key);\n'],
  ],
  // drop from the cache only
  6: [
    ['    // ---- leaving ----\n', INVALIDATE + '    // ---- leaving ----\n'],
  ],
  // a write the store refuses
  7: [
    [FLUSH_DOC_3, FLUSH_DOC_7],
    [FLUSH_MID_5, FLUSH_MID_7],
    ['            flushLock.unlock();\n        }\n    }\n\n',
      '            flushLock.unlock();\n        }\n    }\n\n'
      + '    private void flushQuietly() {\n'
      + '        try {\n'
      + '            flush();\n'
      + '        } catch (IllegalStateException counted) {\n'
      + '            // already counted in the statistics; the background thread carries on\n'
      + '        }\n'
      + '    }\n\n'],
    ['                    sweep(maxWork);\n',
      '                    sweep(maxWork);\n                    flushQuietly();\n'],
  ],
};

let text = read(1);
for (let no = 2; no <= 7; no++) {
  text = apply(text, STEPS[no], no).replace(
    /^package lab\.u08\.steps\.s\d;/m, `package lab.u08.steps.s${no};`);
  fs.writeFileSync(path.join(dir, 's' + no, 'Cache.java'), text);
  console.log(`s${no}/Cache.java  ${text.split('\n').length - 1} lines`);
}
