'use strict';
// One-time: makes the reference answer of the fifteen-minute rep (a snapshot that does
// not block writers) from the stage's own Journal and Cache, into drill/reference/.
//
//   node lab/u23/make-reference.js
//
// Three changes. The journal's snapshot is split in two: rotate(), called under the
// cache's lock, starts the next log; snapshot(live, upTo), called outside it, writes
// the entries and renames. Replay reads every log from the snapshot's number upwards,
// because a crash between the two halves leaves two logs. Cache.save copies the live
// entries and rotates under the lock, then writes outside it.
const fs = require('fs');
const path = require('path');
const here = __dirname;
const stage = path.resolve(here, '../..');
const read = f => fs.readFileSync(path.join(stage, f), 'utf8').replace(/\r/g, '');
const put = (rel, text) => {
  const f = path.join(here, 'drill/reference', rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const once = (text, find, repl) => {
  if (text.split(find).length !== 2) throw new Error('not exactly once: ' + find);
  return text.replace(find, () => repl);
};
const cut = (text, a, b) => {
  const i = text.indexOf(a), j = text.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('cannot cut ' + a);
  return text.slice(i, j);
};

let j = read('repository/Journal.java');
j = once(j, `            Path log = log(generation);
            if (Files.exists(log)) {
`, `            Path log = log(generation);
            // a crash between rotate() and the rename leaves the old snapshot with
            // two logs: read every log from the snapshot's number upwards
            for (;; log = log(++generation)) {
            if (Files.exists(log)) {
`);
j = once(j, `            out = Files.newBufferedWriter(log, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return changes;
`, `            if (!Files.exists(log(generation + 1))) break;
            }
            out = Files.newBufferedWriter(log, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return changes;
`);
const SNAP = cut(j, '    /**\n     * Write every live entry as the new snapshot',
  '    @Override\n    public void close()');
j = once(j, SNAP, `    /**
     * Start the next log, and say its number. Called under the cache's lock, with the
     * copy of the live entries taken under the same hold: every write before it is in
     * the copy, every write after it is in the new log.
     */
    public long rotate() {
        try {
            out.close();
            generation++;
            out = Files.newBufferedWriter(log(generation), StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return generation;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Write the copy as the snapshot that log number upTo follows. Called OUTSIDE the
     * cache's lock: it touches no field a writer touches.
     */
    public void snapshot(List<Map.Entry<K, Write<V>>> live, long upTo) {
        try {
            Path fresh = dir.resolve("snapshot.tmp");
            try (BufferedWriter w = Files.newBufferedWriter(fresh,
                    StandardCharsets.UTF_8)) {
                w.write(upTo + "\\n");
                for (Map.Entry<K, Write<V>> e : live) {
                    Write<V> write = e.getValue();
                    w.write(line("S " + pack(keys.encode(e.getKey())) + " "
                            + pack(values.encode(write.value)) + " "
                            + write.expiresAt));
                }
            }
            Files.move(fresh, dir.resolve("snapshot"),
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
            for (long old = upTo - 1; old >= 0 && Files.exists(log(old)); old--) {
                Files.delete(log(old));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

`);
put('repository/Journal.java', j);

let c = read('services/Cache.java');
const SAVE = cut(c, '    public void save() {', '    public CacheStats stats()');
c = once(c, SAVE, `    public void save() {
        saving.lock();                  // one snapshot at a time; writers do not take it
        try {
            List<Map.Entry<K, Write<V>>> live = new ArrayList<>();
            long upTo;
            lock.lock();
            try {
                if (journal == null) {
                    throw new IllegalStateException("this cache was built without a "
                            + "journal");
                }
                long now = clock.now();
                for (Node<K, V> node : map.values()) {
                    if (!node.absent && node.expiresAt > now) {
                        live.add(Map.entry(node.key, new Write<>(node.value,
                                node.expiresAt)));
                    }
                }
                upTo = journal.rotate();
            } finally {
                lock.unlock();
            }
            journal.snapshot(live, upTo);
        } finally {
            saving.unlock();
        }
    }

`);
c = once(c, '    private Journal<K, V> journal;\n', '    private Journal<K, V> journal;\n'
  + '    private final ReentrantLock saving = new ReentrantLock();\n');
put('services/Cache.java', c);
console.log('made the reference answer');
