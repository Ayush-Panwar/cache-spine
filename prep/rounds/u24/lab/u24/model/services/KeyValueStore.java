package services;

import java.nio.file.Path;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeSet;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import java.util.function.LongSupplier;
import models.ConflictException;
import models.Entry;
import models.ExpiryHeap;
import models.Write;
import models.WriteLayer;
import repository.Journal;

/**
 * The one store that every session shares. It owns the map and the lock. There
 * is no capacity, so there is no order of use to keep: a read changes nothing,
 * and many readers can hold the lock together.
 */
public final class KeyValueStore implements AutoCloseable {
    private static final int PURGE_BATCH = 64;

    private final Map<String, Entry> map = new HashMap<>();
    private final Map<String, TreeSet<String>> byValue = new HashMap<>();
    private final ExpiryHeap heap = new ExpiryHeap();
    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();
    private final LongSupplier clock;
    private final Journal journal;
    private long written;           // the version given to the last write
    private Thread purger;

    /** Opens the store on a directory and brings back what was committed there. */
    public KeyValueStore(Path dir, LongSupplier clock) {
        this.clock = clock;
        this.journal = new Journal(dir);
        for (Map.Entry<String, Write> change : journal.replay()) {
            place(change.getKey(), change.getValue());
        }
    }

    public long now() {
        return clock.getAsLong();
    }

    /** O(1). An entry past its deadline is absent, whether or not it was purged. */
    public String get(String key) {
        lock.readLock().lock();
        try {
            Entry entry = live(key);
            return entry == null ? null : entry.value;
        } finally {
            lock.readLock().unlock();
        }
    }

    /** The number of the write that made this key's value; 0 if it has none. */
    public long version(String key) {
        lock.readLock().lock();
        try {
            Entry entry = live(key);
            return entry == null ? 0 : entry.version;
        } finally {
            lock.readLock().unlock();
        }
    }

    /**
     * A whole write-set, or none of it, in one hold of the write lock. DECIDE:
     * every key the transaction saw must still have the version it saw. Then the
     * log, then the map: nobody can read a change that is not on disk.
     */
    public void applyAll(WriteLayer layer) {
        lock.writeLock().lock();
        try {
            for (Map.Entry<String, Long> saw : layer.seen().entrySet()) {
                Entry entry = live(saw.getKey());
                long current = entry == null ? 0 : entry.version;
                if (current != saw.getValue()) {
                    throw new ConflictException(saw.getKey());
                }
            }
            if (layer.writes().isEmpty()) return;
            journal.append(layer.writes());
            for (Map.Entry<String, Write> e : layer.writes().entrySet()) {
                place(e.getKey(), e.getValue());
            }
        } finally {
            lock.writeLock().unlock();
        }
    }

    /** Entries held in memory, expired ones included until they are purged. */
    public int size() {
        lock.readLock().lock();
        try {
            return map.size();
        } finally {
            lock.readLock().unlock();
        }
    }

    /**
     * Active expiry. Takes the write lock for at most one batch at a time, so a
     * thousand dead keys never hold up a reader for a thousand removals.
     */
    public int purge() {
        int removed = 0;
        boolean more = true;
        while (more) {
            lock.writeLock().lock();
            try {
                long now = now();
                int batch = 0;
                String key;
                while (batch++ < PURGE_BATCH && (key = heap.pollDue(now)) != null) {
                    Entry entry = map.get(key);
                    if (entry == null || entry.expiresAt > now) continue;  // stale
                    drop(key);
                    removed++;
                }
                more = batch > PURGE_BATCH;
            } finally {
                lock.writeLock().unlock();
            }
        }
        return removed;
    }

    /** The background thread only calls purge(). Tests call it directly. */
    public synchronized void startPurger(long everyMillis) {
        if (purger != null) return;
        purger = new Thread(() -> {
            try {
                while (true) {
                    Thread.sleep(everyMillis);
                    purge();
                }
            } catch (InterruptedException stopped) {
                // close() asked for this
            }
        }, "purger");
        purger.setDaemon(true);
        purger.start();
    }

    /** SAVE. Readers go on; writers wait until the snapshot is on disk. */
    public void save() {
        lock.readLock().lock();
        try {
            long now = now();
            Map<String, Write> all = new LinkedHashMap<>();
            for (Map.Entry<String, Entry> e : map.entrySet()) {
                Entry entry = e.getValue();
                if (entry.expiresAt <= now) continue;
                all.put(e.getKey(), new Write(entry.value, entry.expiresAt));
            }
            journal.snapshot(all);
        } finally {
            lock.readLock().unlock();
        }
    }

    /** Stretch: the live keys that hold this value, sorted. */
    public TreeSet<String> keysOf(String value) {
        lock.readLock().lock();
        try {
            TreeSet<String> keys = new TreeSet<>();
            for (String key : byValue.getOrDefault(value, new TreeSet<>())) {
                if (live(key) != null) keys.add(key);
            }
            return keys;
        } finally {
            lock.readLock().unlock();
        }
    }

    @Override
    public synchronized void close() {
        if (purger != null) purger.interrupt();
        journal.close();
    }

    private Entry live(String key) {
        Entry entry = map.get(key);
        return entry == null || entry.expiresAt <= now() ? null : entry;
    }

    /** The one way in. Caller holds the write lock (or is the constructor). */
    private void place(String key, Write write) {
        drop(key);
        if (write.isDelete() || write.expiresAt <= now()) return;
        map.put(key, new Entry(write.value, write.expiresAt, ++written));
        byValue.computeIfAbsent(write.value, v -> new TreeSet<>()).add(key);
        if (write.expiresAt != Write.NEVER) heap.add(key, write.expiresAt);
    }

    /** The one way out: a delete, an overwrite and a purge all leave here. */
    private void drop(String key) {
        Entry old = map.remove(key);
        if (old == null) return;
        TreeSet<String> keys = byValue.get(old.value);
        keys.remove(key);
        if (keys.isEmpty()) byValue.remove(old.value);
    }
}
