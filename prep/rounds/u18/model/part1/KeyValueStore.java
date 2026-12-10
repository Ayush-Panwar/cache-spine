import java.util.HashMap;
import java.util.Map;

/**
 * An in-memory key-value store, built one part at a time.
 *
 * 1. set, get, delete. A missing key reads as null. A null key or value is refused.
 *
 * Out of scope until asked: more than one thread, a limit on size, a restart.
 */
public class KeyValueStore {
    private final Map<String, Entry> map = new HashMap<>();

    public void set(String key, String value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("key and value must not be null");
        }
        write(key, new Entry(value));
    }

    public String get(String key) {
        Entry held = map.get(key);
        return held == null ? null : held.value;
    }

    public boolean delete(String key) {
        if (map.get(key) == null) return false;      // nothing there: not a change
        write(key, null);
        return true;
    }

    /** The one place a key's state changes. A null entry means the key leaves. */
    private void write(String key, Entry next) {
        if (next == null) {
            map.remove(key);
        } else {
            map.put(key, next);
        }
    }
}
