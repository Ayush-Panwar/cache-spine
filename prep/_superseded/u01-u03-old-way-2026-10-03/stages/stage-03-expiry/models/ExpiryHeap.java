package models;

import java.util.ArrayList;
import java.util.List;
import java.util.PriorityQueue;

/**
 * The deadlines, earliest first. The entry that expires next is at the top, so
 * finding the expired ones never means looking at the live ones.
 */
public class ExpiryHeap<K> {

    /** "This key expires at this tick." True on the day the pair was added. */
    public static final class Pair<K> {
        public final long deadline;
        public final K key;

        Pair(long deadline, K key) {
            this.deadline = deadline;
            this.key = key;
        }
    }

    private final PriorityQueue<Pair<K>> heap =
        new PriorityQueue<>((a, b) -> Long.compare(a.deadline, b.deadline));

    /** O(log n). */
    public void add(long deadline, K key) {
        heap.add(new Pair<>(deadline, key));
    }

    /** O(log n). Takes the earliest pair out if it is due; otherwise null. */
    public Pair<K> pollDue(long now) {
        Pair<K> first = heap.peek();
        if (first == null || first.deadline > now) return null;
        return heap.poll();
    }

    public int size() {
        return heap.size();
    }

    /** For the checks: a copy of every pair, earliest first. */
    public List<Pair<K>> pairs() {
        List<Pair<K>> copy = new ArrayList<>(heap);
        copy.sort((a, b) -> Long.compare(a.deadline, b.deadline));
        return copy;
    }
}
