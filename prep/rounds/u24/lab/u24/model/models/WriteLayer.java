package models;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The writes of one open transaction, which are not in the store yet, and the
 * version each key had when this transaction first read or wrote it.
 */
public final class WriteLayer {
    private final Map<String, Write> writes = new LinkedHashMap<>();
    private final Map<String, Long> seen = new HashMap<>();

    public void put(String key, Write write) {
        writes.put(key, write);
    }

    public boolean contains(String key) {
        return writes.containsKey(key);
    }

    public Write get(String key) {
        return writes.get(key);
    }

    /** Remember the version at first sight. Later calls change nothing. */
    public void saw(String key, long version) {
        seen.putIfAbsent(key, version);
    }

    public Map<String, Write> writes() {
        return writes;
    }

    public Map<String, Long> seen() {
        return seen;
    }

    /** An inner COMMIT: its writes go on top of this layer's. */
    public void absorb(WriteLayer inner) {
        writes.putAll(inner.writes);
        for (Map.Entry<String, Long> e : inner.seen.entrySet()) {
            seen.putIfAbsent(e.getKey(), e.getValue());
        }
    }
}
