package lab.u03.steps;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import java.util.PriorityQueue;
import models.ExpiryHeap;
import models.Node;

/**
 * Reads the pairs a cache's heap holds, by reflection, so a lab program can count
 * them. The cache has no method for this and needs none: only the lab asks.
 */
public final class Peek {
    private Peek() {
    }

    /** How many pairs the heap of this cache holds, stale ones included. */
    public static int pairs(Object cache) {
        try {
            Field held = cache.getClass().getDeclaredField("heap");
            held.setAccessible(true);
            return ((ExpiryHeap<?, ?>) held.get(cache)).size();
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Every pair as "deadline:key", earliest first. */
    public static List<String> list(Object cache) {
        try {
            Field held = cache.getClass().getDeclaredField("heap");
            held.setAccessible(true);
            ExpiryHeap<?, ?> heap = (ExpiryHeap<?, ?>) held.get(cache);
            Field queue = ExpiryHeap.class.getDeclaredField("heap");
            queue.setAccessible(true);
            List<long[]> order = new ArrayList<>();
            List<String> keys = new ArrayList<>();
            for (Object due : (PriorityQueue<?>) queue.get(heap)) {
                Method at = due.getClass().getDeclaredMethod("at");
                Method node = due.getClass().getDeclaredMethod("node");
                at.setAccessible(true);
                node.setAccessible(true);
                order.add(new long[] {(long) at.invoke(due), keys.size()});
                keys.add(String.valueOf(((Node<?, ?>) node.invoke(due)).key));
            }
            order.sort((a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0])
                    : keys.get((int) a[1]).compareTo(keys.get((int) b[1])));
            List<String> out = new ArrayList<>();
            for (long[] pair : order) out.add(pair[0] + ":" + keys.get((int) pair[1]));
            return out;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}
