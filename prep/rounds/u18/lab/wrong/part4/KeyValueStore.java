import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.LongSupplier;

/**
 * A WRONG answer to part 4: a change remembers the value it replaced, and nothing
 * else about the entry. Everything else is the model answer.
 *
 * An in-memory key-value store, built one part at a time.
 *
 * 1. set, get, delete. A missing key reads as null. A null key or value is refused.
 * 2. scan(prefix): the keys that start with the prefix, in String order.
 * 3. set with a time to live, in ticks of a clock the caller hands in: it can be
 *    read until the tick it was set plus the time to live, not at it. getAsOf and
 *    scanAsOf read the store as it was at an earlier tick.
 * 4. undo and redo of the caller's changes. A delete that found nothing is not a
 *    change. A new change empties what could be redone.
 *
 * Out of scope until asked: more than one thread, a limit on size, a restart.
 */
public class KeyValueStore {
    private final Map<String, Entry> map = new HashMap<>();
    private final TreeSet<String> sorted = new TreeSet<>();   // same keys, sorted
    private final LongSupplier clock;
    // every state a key has had: key -> (the tick of the write -> what was written)
    private final TreeMap<String, TreeMap<Long, Entry>> history = new TreeMap<>();
    private final Deque<Change> done = new ArrayDeque<>();   // newest on top
    private final Deque<Change> undone = new ArrayDeque<>();

    public KeyValueStore() {
        this(() -> 0L);                              // a clock that never moves
    }

    public KeyValueStore(LongSupplier clock) {
        this.clock = clock;
    }

    public void set(String key, String value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("key and value must not be null");
        }
        change(key, new Entry(value));
    }

    public void set(String key, String value, long ttl) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("key and value must not be null");
        }
        if (ttl <= 0) throw new IllegalArgumentException("ttl must be 1 or more");
        change(key, new Entry(value, clock.getAsLong() + ttl));
    }

    public String get(String key) {
        Entry held = find(key);
        return held == null ? null : held.value;
    }

    public boolean delete(String key) {
        if (find(key) == null) return false;         // nothing there: not a change
        change(key, null);
        return true;
    }

    public List<String> scan(String prefix) {
        if (prefix == null) throw new IllegalArgumentException("prefix is null");
        List<String> found = new ArrayList<>();
        for (String key : sorted.tailSet(prefix)) {  // from the first key >= prefix
            if (!key.startsWith(prefix)) break;      // and the matches sit together
            if (find(key) != null) found.add(key);
        }
        return found;
    }

    public String getAsOf(String key, long tick) {
        TreeMap<Long, Entry> versions = history.get(key);
        if (versions == null) return null;               // never written
        // the last write at or before that tick
        Map.Entry<Long, Entry> last = versions.floorEntry(tick);
        Entry then = last == null ? null : last.getValue();
        if (then == null) return null;                   // not yet set, or deleted
        return tick < then.expiresAt ? then.value : null;    // or expired by then
    }

    public List<String> scanAsOf(String prefix, long tick) {
        if (prefix == null) throw new IllegalArgumentException("prefix is null");
        List<String> found = new ArrayList<>();
        for (String key : history.tailMap(prefix).keySet()) {
            if (!key.startsWith(prefix)) break;
            if (getAsOf(key, tick) != null) found.add(key);
        }
        return found;
    }

    public boolean undo() {
        if (done.isEmpty()) return false;
        Change last = done.pop();
        write(last.key, last.before == null ? null : new Entry(last.before));
        undone.push(last);
        return true;
    }

    public boolean redo() {
        if (undone.isEmpty()) return false;
        Change next = undone.pop();
        write(next.key, next.after == null ? null : new Entry(next.after));
        done.push(next);
        return true;
    }

    /** A caller's change: written, and remembered so that it can be taken back. */
    private void change(String key, Entry next) {
        Entry before = find(key);
        write(key, next);
        done.push(new Change(key, before == null ? null : before.value,
                next == null ? null : next.value));
        undone.clear();
    }

    /** A key's entry, if it can be read now. An expired one counts as absent. */
    private Entry find(String key) {
        Entry held = map.get(key);
        return held != null && clock.getAsLong() < held.expiresAt ? held : null;
    }

    /** The one place a key's state changes. A null entry means the key leaves. */
    private void write(String key, Entry next) {
        if (next == null) {
            map.remove(key);
            sorted.remove(key);
        } else {
            map.put(key, next);
            sorted.add(key);
        }
        history.computeIfAbsent(key, k -> new TreeMap<>())
                .put(clock.getAsLong(), next);
    }
}
