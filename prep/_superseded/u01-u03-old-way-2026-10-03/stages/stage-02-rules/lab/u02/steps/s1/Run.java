package lab.u02.steps.s1;

import java.util.List;
import services.Cache;

/** Runs step 1: stage 1's cache with a second rule added by a flag. */
public class Run {
    static String whoLeft(boolean fifo) {
        Cache<String, Integer> cache = new Cache<>(3, fifo);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("A");
        cache.put("D", 4);
        List<?> held = (List<?>) cache.audit().get("mapKeys");
        for (String k : new String[] {"A", "B", "C"}) {
            if (!held.contains(k)) return k;
        }
        return "nobody";
    }

    public static void main(String[] args) {
        String lru = whoLeft(false);
        String fifo = whoLeft(true);
        System.out.println("capacity 3; put A, B, C; get(A); put D");
        System.out.println("flag off, least recently used:    " + lru + " left");
        System.out.println("flag on, first in first out:      " + fifo + " left");
        System.out.println();
        System.out.println("VERDICT: " + ("B".equals(lru) && "A".equals(fifo) ? "PASS"
            : "FAIL") + " one class now holds two rules; " + lru
            + " left under the first and " + fifo + " under the second");
    }
}
