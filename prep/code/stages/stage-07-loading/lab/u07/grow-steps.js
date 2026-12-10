'use strict';
// Writes the cache as it stood at each step of unit seven, from stage six's two
// service files, one small change at a time: lab/u07/steps/s0 .. s7, the wrong
// version in lab/u07/wrong, and the reference answer of the fifteen-minute rep.
// Every change is a piece of text that must be found exactly once in the step
// before; the script stops if one is not. Step 7 must come out as the stage's own
// services/, the package line aside: run-all.sh checks that.
//
//   node lab/u07/grow-steps.js <folder holding stage six's services/>
//
// The Run.java of each step, and Load.java in steps 3 to 5, are written by hand.

const fs = require('fs');
const path = require('path');

const here = __dirname;
const from = process.argv[2];
if (!from) throw new Error('give the folder that holds stage six\'s services/');

function once(text, find, put, what) {
  const at = text.indexOf(find);
  if (at < 0 || text.indexOf(find, at + 1) >= 0) {
    throw new Error(what + ': the text to change is not there exactly once:\n' + find);
  }
  return text.replace(find, () => put);
}
const grow = (text, changes, what) =>
  changes.reduce((now, [find, put]) => once(now, find, put, what), text);

function save(folder, pkg, cache, builder) {
  fs.mkdirSync(folder, { recursive: true });
  const line = 'package ' + pkg + ';';
  fs.writeFileSync(path.join(folder, 'Cache.java'),
    once(cache, 'package services;', line, pkg));
  if (builder) {
    fs.writeFileSync(path.join(folder, 'CacheBuilder.java'),
      once(builder, 'package services;', line, pkg));
  }
}

let cache = fs.readFileSync(path.join(from, 'services', 'Cache.java'), 'utf8');
let builder = fs.readFileSync(path.join(from, 'services', 'CacheBuilder.java'), 'utf8');
if (cache.includes('\r') || builder.includes('\r')) throw new Error('CRLF in the source');
const step = no => save(path.join(here, 'steps', 's' + no), 'lab.u07.steps.s' + no,
  cache, builder);
step(0);

// ---- step 1: a loader, called where the miss is seen (under the lock)
builder = grow(builder, [
  ['import strategies.ExpiryPolicy;\n',
    'import strategies.ExpiryPolicy;\nimport strategies.Loader;\n'],
  ['    Weigher<K, V> weigher = (key, value) -> 1;\n',
    '    Weigher<K, V> weigher = (key, value) -> 1;\n    Loader<K, V> loader;\n'],
  ['    public Cache<K, V> build() {',
    `    public CacheBuilder<K, V> loader(Loader<K, V> loader) {
        this.loader = loader;
        return this;
    }

    public Cache<K, V> build() {`],
], 'step 1 builder');
cache = grow(cache, [
  ['import strategies.ExpiryPolicy;\n',
    'import strategies.ExpiryPolicy;\nimport strategies.Loader;\n'],
  ['    private long weight;\n',
    '    private long weight;\n    private final Loader<K, V> loader;\n'],
  ['        this.weigher = b.weigher;\n',
    '        this.weigher = b.weigher;\n        this.loader = b.loader;\n'],
  [`            stats.misses++;
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return null;
    }
`, `            stats.misses++;
            if (loader == null) return null;
            V value;
            try {
                value = loader.load(key);
            } catch (Exception failure) {
                throw new IllegalStateException("load failed: " + key, failure);
            }
            if (value != null) write(newNode(key, value, defaultTtl));
            return value;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`],
], 'step 1');
step(1);

// ---- step 2: the loader is called after the lock is released
cache = grow(cache, [
  [`            if (loader == null) return null;
            V value;
            try {
                value = loader.load(key);
            } catch (Exception failure) {
                throw new IllegalStateException("load failed: " + key, failure);
            }
            if (value != null) write(newNode(key, value, defaultTtl));
            return value;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
`, `            if (loader == null) return null;
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return finishLoad(key);
    }
`],
  ['    public CacheStats stats() {', `    // ---- loading ----

    /**
     * Outside the lock: ask the loader, then store what it found as a put would.
     */
    private V finishLoad(K key) {
        V value;
        try {
            value = loader.load(key);
        } catch (Exception failure) {
            throw new IllegalStateException("load failed: " + key, failure);
        }
        Node<K, V> fresh = newNode(key, value, defaultTtl);
        lock.lock();
        try {
            if (value != null) write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return value;
    }

    public CacheStats stats() {`],
], 'step 2');
step(2);

// ---- step 3: one load in flight per key
cache = grow(cache, [
  ['    private final Loader<K, V> loader;\n',
    '    private final Loader<K, V> loader;\n'
    + '    private final Map<K, Load<V>> loads = new HashMap<>();\n'],
  ['    public V get(K key) {\n        lock.lock();',
    '    public V get(K key) {\n        Load<V> load;\n        lock.lock();'],
  ['            if (loader == null) return null;\n        } finally {',
    '            if (loader == null) return null;\n            load = joinLoad(key);\n'
    + '        } finally {'],
  ['        return finishLoad(key);', '        return finishLoad(key, load);'],
  [`    /**
     * Outside the lock: ask the loader, then store what it found as a put would.
     */
    private V finishLoad(K key) {
        V value;`, `    /**
     * One load per key at a time. Called under the lock, in the same hold that saw
     * the miss.
     */
    private Load<V> joinLoad(K key) {
        Load<V> load = loads.get(key);
        if (load == null) {
            load = new Load<>();
            loads.put(key, load);
        }
        return load;
    }

    /**
     * Outside the lock. The thread that started the load runs the loader; every
     * other thread waits for its answer.
     */
    private V finishLoad(K key, Load<V> load) {
        if (load.leader != Thread.currentThread()) return load.await();
        V value;`],
  [`        lock.lock();
        try {
            if (value != null) write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return value;`, `        lock.lock();
        try {
            loads.remove(key);
            if (value != null) write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        load.complete(value);
        return value;`],
  ['            audit.weight = weight;\n',
    '            audit.weight = weight;\n            audit.loading.addAll(loads.keySet());\n'],
], 'step 3');
step(3);

// ---- step 4: a load that fails
cache = grow(cache, [
  [`        } catch (Exception failure) {
            throw new IllegalStateException("load failed: " + key, failure);
        }
        Node<K, V> fresh`, `        } catch (Exception failure) {
            lock.lock();
            try {
                loads.remove(key);
                stats.loadFailures++;
            } finally {
                lock.unlock();
            }
            load.fail(failure);
            throw new IllegalStateException("load failed: " + key, failure);
        }
        Node<K, V> fresh`],
  ['            loads.remove(key);\n            if (value != null) write(fresh);',
    '            loads.remove(key);\n            stats.loads++;\n'
    + '            if (value != null) write(fresh);'],
], 'step 4');
step(4);

// ---- step 5: a load overtaken by a write or a remove
cache = grow(cache, [
  ['        if (node.expiresAt < earlier) heap.add(node);\n        return true;',
    '        if (node.expiresAt < earlier) heap.add(node);\n        overtake(key);\n'
    + '        return true;'],
  ['    private V erase(K key) {\n        Node<K, V> node = find(key);',
    '    private V erase(K key) {\n        overtake(key);\n        Node<K, V> node = find(key);'],
  ['        try {\n            for (Node<K, V> node : new ArrayList<>(map.values())) {',
    '        try {\n            for (Load<V> load : loads.values()) load.overtaken = true;\n'
    + '            for (Node<K, V> node : new ArrayList<>(map.values())) {'],
  ['        weight -= node.weight;\n        tell(node, cause);',
    '        weight -= node.weight;\n        overtake(node.key);\n        tell(node, cause);'],
  ['        if (load == null) {\n            load = new Load<>();',
    '        if (load == null || load.overtaken) {\n            load = new Load<>();'],
  [`        return load;
    }

    /**
     * Outside the lock.`, `        return load;
    }

    /**
     * The key was written or removed: a load of it that is still running must not
     * store what it finds.
     */
    private void overtake(K key) {
        Load<V> load = loads.get(key);
        if (load != null) load.overtaken = true;
    }

    /**
     * Outside the lock.`],
  ['                loads.remove(key);\n                stats.loadFailures++;',
    '                loads.remove(key, load);\n                stats.loadFailures++;'],
  [`            loads.remove(key);
            stats.loads++;
            if (value != null) write(fresh);`, `            loads.remove(key, load);
            stats.loads++;
            if (load.overtaken) {
                Node<K, V> newer = find(key);
                if (newer != null) value = newer.value;
            } else if (value != null) {
                write(fresh);
            }`],
], 'step 5');
step(5);

// ---- step 6: a loader that asks the cache for its own key
cache = grow(cache, [
  ['import models.ExpiryHeap;\n', 'import models.ExpiryHeap;\nimport models.Load;\n'],
  [`        if (load.leader != Thread.currentThread()) return load.await();
        V value;`, `        if (load.leader != Thread.currentThread()) return load.await();
        if (load.running) {
            throw new IllegalStateException("the loader for " + key
                    + " asked the cache for " + key);
        }
        load.running = true;
        V value;`],
], 'step 6');
step(6);

// ---- step 7: an absence remembered
builder = grow(builder, [
  ['    Loader<K, V> loader;\n', '    Loader<K, V> loader;\n    long negativeTtl;\n'],
  ['    public Cache<K, V> build() {',
    `    /** Remember, for this long, that the loader found nothing for a key. */
    public CacheBuilder<K, V> rememberAbsent(long ttl) {
        this.negativeTtl = ttl;
        return this;
    }

    public Cache<K, V> build() {`],
], 'step 7 builder');
cache = grow(cache, [
  ['    private final Loader<K, V> loader;\n',
    '    private final Loader<K, V> loader;\n    private final long negativeTtl;\n'],
  ['        this.loader = b.loader;\n',
    '        this.loader = b.loader;\n        this.negativeTtl = b.negativeTtl;\n'],
  ['            return node != null;\n', '            return node != null && !node.absent;\n'],
  ['            if (node != null) return node.value;\n            write(fresh);',
    '            if (node != null && !node.absent) return node.value;\n            write(fresh);'],
  ['            if (node == null) return false;\n            return write(fresh);',
    '            if (node == null || node.absent) return false;\n            return write(fresh);'],
  ['            node.weight = fresh.weight;\n',
    '            node.weight = fresh.weight;\n            node.absent = fresh.absent;\n'],
  ['        Node<K, V> fresh = newNode(key, value, defaultTtl);\n        lock.lock();\n'
    + '        try {\n            loads.remove(key, load);',
    '        Node<K, V> fresh = newNode(key, value, value == null ? negativeTtl\n'
    + '                : defaultTtl);\n        fresh.absent = value == null;\n'
    + '        lock.lock();\n        try {\n            loads.remove(key, load);'],
  ['            } else if (value != null) {',
    '            } else if (value != null || negativeTtl > 0) {'],
], 'step 7');
step(7);

// ---- the wrong version: the load is registered in a second hold of the lock
save(path.join(here, 'wrong'), 'lab.u07.wrong', grow(cache, [
  [`            if (loader == null) return null;
            load = joinLoad(key);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return finishLoad(key, load);`, `            if (loader == null) return null;
        } finally {
            lock.unlock();
            afterUnlock();
        }
        lock.lock();
        try {
            load = joinLoad(key);
        } finally {
            lock.unlock();
        }
        return finishLoad(key, load);`],
], 'wrong'), builder);

// ---- the reference answer of the fifteen-minute rep: getAsync, over the stage
fs.writeFileSync(path.join(here, 'drill', 'reference', 'services', 'Cache.java'),
  grow(cache, [
    ['import java.util.Map;\n',
      'import java.util.Map;\nimport java.util.concurrent.CompletableFuture;\n'],
    ['    /** The value, if it is live, without counting as a use. */',
      `    /**
     * The value, later. A hit is answered at once. A miss is loaded on another
     * thread by an ordinary get, so it joins the one load in flight for the key.
     */
    public CompletableFuture<V> getAsync(K key) {
        lock.lock();
        try {
            if (find(key) != null) {
                return CompletableFuture.completedFuture(get(key));
            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return CompletableFuture.supplyAsync(() -> get(key));
    }

    /** The value, if it is live, without counting as a use. */`],
  ], 'reference'));
console.log('steps s0 to s7, the wrong version and the reference answer written');
