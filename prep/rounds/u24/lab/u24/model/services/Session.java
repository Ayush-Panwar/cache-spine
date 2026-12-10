package services;

import java.util.ArrayDeque;
import java.util.Deque;
import models.Write;
import models.WriteLayer;

/**
 * One client's view of the store. Outside a transaction a write goes straight
 * to the store. Inside one, writes collect in a layer only this session can
 * see, and BEGIN inside BEGIN adds a layer. One session, one thread.
 */
public final class Session {
    private final KeyValueStore store;
    // innermost on top
    private final Deque<WriteLayer> layers = new ArrayDeque<>();

    public Session(KeyValueStore store) {
        this.store = store;
    }

    /** This session's own open write, innermost layer first; else the store. */
    public String get(String key) {
        for (WriteLayer layer : layers) {
            if (!layer.contains(key)) continue;
            Write write = layer.get(key);
            return write.expiresAt <= store.now() ? null : write.value;
        }
        // The version is read BEFORE the value. If a commit lands between the two,
        // this transaction holds an old version and is refused: the safe mistake.
        if (!layers.isEmpty()) layers.peek().saw(key, store.version(key));
        return store.get(key);
    }

    /** ttlSeconds counts from now, the SET, also when the COMMIT comes later. */
    public void set(String key, String value, long ttlSeconds) {
        long at = ttlSeconds <= 0 ? Write.NEVER : store.now() + ttlSeconds;
        write(key, new Write(value, at));
    }

    public void delete(String key) {
        write(key, Write.delete());
    }

    private void write(String key, Write write) {
        if (layers.isEmpty()) {
            WriteLayer single = new WriteLayer();
            single.put(key, write);
            store.applyAll(single);
            return;
        }
        layers.peek().saw(key, store.version(key));
        layers.peek().put(key, write);
    }

    public void begin() {
        layers.push(new WriteLayer());
    }

    /**
     * An inner COMMIT merges into the transaction around it. The outermost one
     * hands the store one write-set. Refused, the whole transaction is gone.
     */
    public void commit() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        WriteLayer top = layers.pop();
        if (!layers.isEmpty()) {
            layers.peek().absorb(top);
            return;
        }
        store.applyAll(top);
    }

    /** ROLLBACK drops the innermost open transaction, and nothing else. */
    public void rollback() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        layers.pop();
    }
}
