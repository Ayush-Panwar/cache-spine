import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.LongSupplier;

/**
 * A WRONG answer to part 3, and a reasonable first design: part 1 as a map of
 * strings, and every later part as one more map beside it.
 */
public class KeyValueStore {
    private final TreeMap<String, String> values = new TreeMap<>();
    private final Map<String, Long> deadlines = new HashMap<>();     // part 3
    private final Map<String, TreeMap<Long, String>> history = new HashMap<>();
    private final LongSupplier clock;

    public KeyValueStore() {
        this(() -> 0L);
    }

    public KeyValueStore(LongSupplier clock) {
        this.clock = clock;
    }

    public void set(String key, String value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("key and value must not be null");
        }
        values.put(key, value);
        deadlines.remove(key);
        history.computeIfAbsent(key, k -> new TreeMap<>())
                .put(clock.getAsLong(), value);
    }

    public void set(String key, String value, long ttl) {
        if (ttl <= 0) throw new IllegalArgumentException("ttl must be 1 or more");
        set(key, value);
        deadlines.put(key, clock.getAsLong() + ttl);
    }

    public String get(String key) {
        return expired(key) ? null : values.get(key);
    }

    public boolean delete(String key) {
        if (expired(key) || !values.containsKey(key)) return false;
        values.remove(key);
        deadlines.remove(key);
        history.get(key).put(clock.getAsLong(), null);
        return true;
    }

    public List<String> scan(String prefix) {
        if (prefix == null) throw new IllegalArgumentException("prefix is null");
        List<String> found = new ArrayList<>();
        for (String key : values.tailMap(prefix).keySet()) {
            if (!key.startsWith(prefix)) break;
            if (!expired(key)) found.add(key);
        }
        return found;
    }

    public String getAsOf(String key, long tick) {
        TreeMap<Long, String> versions = history.get(key);
        if (versions == null) return null;
        Map.Entry<Long, String> last = versions.floorEntry(tick);
        return last == null ? null : last.getValue();
    }

    public List<String> scanAsOf(String prefix, long tick) {
        if (prefix == null) throw new IllegalArgumentException("prefix is null");
        List<String> found = new ArrayList<>();
        for (String key : new TreeMap<>(history).keySet()) {
            if (!key.startsWith(prefix)) continue;
            if (getAsOf(key, tick) != null) found.add(key);
        }
        return found;
    }

    private boolean expired(String key) {
        long deadline = deadlines.getOrDefault(key, 0L);     // 0: no deadline
        return deadline <= clock.getAsLong();
    }
}
