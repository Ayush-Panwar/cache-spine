package models;

import java.util.PriorityQueue;

/**
 * Deadlines, the earliest on top. A pair is never searched for or taken out early:
 * when a key is written again its old pair stays and goes stale. Whoever pops a
 * pair checks it against the entry before acting on it.
 */
public final class ExpiryHeap {
    private static final class Due {
        final long at;
        final String key;

        Due(long at, String key) {
            this.at = at;
            this.key = key;
        }
    }

    private final PriorityQueue<Due> heap =
            new PriorityQueue<>((a, b) -> Long.compare(a.at, b.at));

    public void add(String key, long at) {
        heap.add(new Due(at, key));
    }

    /** The key of the earliest pair if it is due by now, else null. */
    public String pollDue(long now) {
        if (heap.isEmpty() || heap.peek().at > now) return null;
        return heap.poll().key;
    }
}
