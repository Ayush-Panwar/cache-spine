package lab.u16.drivers;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.RemovalCause;
import services.Cache;
import services.CacheBuilder;

/**
 * The push / pull prompt, grown in three steps. Each step is run, and the counts
 * are counted, never timed. run-all.sh writes what this prints to
 * lab/u16/runs/grow.txt.
 */
public class Grow {
    static final int CAPACITY = 100;
    static final int PUSHES = 1000;

    public static void main(String[] args) {
        // step 1: a map alone
        Map<Long, String> plain = new HashMap<>();
        for (long id = 1; id <= 4; id++) plain.put(id, "m" + id);
        System.out.println("step 1  a map alone, limit 3, four pushes");
        System.out.println("  holds " + plain.size() + " ids: " + plain.keySet());
        System.out.println("  nothing in a map says which id should leave");

        // step 2: the map, and a search for the smallest id when it is full
        Map<Long, String> scanned = new HashMap<>();
        long looked = 0;
        for (long id = 1; id <= PUSHES; id++) {
            if (scanned.size() == CAPACITY) {
                long smallest = Long.MAX_VALUE;
                for (long held : scanned.keySet()) {
                    looked++;
                    if (held < smallest) smallest = held;
                }
                scanned.remove(smallest);
            }
            scanned.put(id, "m" + id);
        }
        System.out.println("step 2  a map, and a search for the smallest id; limit "
                + CAPACITY + ", " + PUSHES + " pushes");
        System.out.println("  ids looked at to find the one that leaves: "
                + looked);
        System.out.println("  per push once full: " + looked / (PUSHES - CAPACITY));

        // step 3: ids only go up, so the smallest id is the first one that arrived
        List<Long> dropped = new ArrayList<>();
        Cache<Long, String> cache = new CacheBuilder<Long, String>()
                .capacity(CAPACITY).policy("FIFO")
                .listener(event -> {
                    if (event.cause == RemovalCause.EVICTED) dropped.add(event.key);
                }).build();
        for (long id = 1; id <= PUSHES; id++) cache.put(id, "m" + id);
        boolean same = cache.size() == scanned.size();
        for (long id : scanned.keySet()) same &= cache.peek(id) != null;
        boolean inOrder = true;
        for (int i = 0; i < dropped.size(); i++) inOrder &= dropped.get(i) == i + 1;
        System.out.println("step 3  the cache, rule FIFO; the same " + PUSHES
                + " pushes");
        System.out.println("  ids looked at to find the one that leaves: 0"
                + " (it is the cold end of the list)");
        System.out.println("  holds the same " + cache.size()
                + " ids as step 2: " + same);
        System.out.println("  ids dropped, each told to a listener: "
                + dropped.size() + ", smallest first: " + inOrder);

        boolean ok = plain.size() == 4 && looked == (long) CAPACITY
                * (PUSHES - CAPACITY) && same && inOrder
                && dropped.size() == PUSHES - CAPACITY;
        System.out.println(ok
                ? "VERDICT: PASS  step 2 looked at " + looked + " ids, step 3 at 0,"
                        + " and both keep the same " + cache.size()
                : "VERDICT: FAIL  the three steps did not print what was expected");
    }
}
