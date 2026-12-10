package lab.u02.steps.s3;

import java.util.List;
import services.Cache;
import strategies.FifoPolicy;

/** Runs step 3: a second rule handed to step 2's cache, which is not edited. */
public class Run {
    static String whoLeft(Cache<String, Integer> cache) {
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
        String lru = whoLeft(new Cache<>(3));
        String fifo = whoLeft(new Cache<>(3, new FifoPolicy<>()));
        System.out.println("capacity 3; put A, B, C; get(A); put D");
        System.out.println("new Cache<>(3):                       " + lru + " left");
        System.out.println("new Cache<>(3, new FifoPolicy<>()):   " + fifo + " left");
        System.out.println();
        System.out.println("VERDICT: " + ("B".equals(lru) && "A".equals(fifo) ? "PASS"
            : "FAIL") + " the same two answers as the flag gave, and Cache.java was "
            + "not opened");
    }
}
