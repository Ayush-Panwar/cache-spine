package lab.u22.wrong;

import java.util.ArrayDeque;
import java.util.Deque;
import services.Cache;

/**
 * The version many people write first: one class per kind of command, each with a
 * hand-written inverse. A SET remembers the old value and puts it back; a DELETE
 * remembers the value it removed. It is a real design, and it is the textbook
 * picture of the Command pattern. On this cache it is wrong in three ways, and
 * lab/u22/drivers/WrongRun.java runs each one.
 */
public final class InverseSession<K, V> {
    /** A change and its hand-written inverse. */
    public interface Step {
        void undo();
    }

    private final Cache<K, V> cache;
    private final Deque<Step> done = new ArrayDeque<>();

    public InverseSession(Cache<K, V> cache) {
        this.cache = cache;
    }

    public void set(K key, V value, long ttl) {
        V old = cache.peek(key);
        cache.put(key, value, ttl);
        done.push(new SetStep(key, old));
    }

    public void delete(K key) {
        V old = cache.remove(key);
        done.push(new DeleteStep(key, old));
    }

    public boolean undo() {
        if (done.isEmpty()) return false;
        done.pop().undo();
        return true;
    }

    /** The inverse of a SET: put the old value back, or remove the key. */
    private final class SetStep implements Step {
        private final K key;
        private final V old;

        SetStep(K key, V old) {
            this.key = key;
            this.old = old;
        }

        public void undo() {
            if (old == null) cache.remove(key);
            else cache.put(key, old);
        }
    }

    /** The inverse of a DELETE: put the removed value back. */
    private final class DeleteStep implements Step {
        private final K key;
        private final V old;

        DeleteStep(K key, V old) {
            this.key = key;
            this.old = old;
        }

        public void undo() {
            if (old != null) cache.put(key, old);
        }
    }
}
