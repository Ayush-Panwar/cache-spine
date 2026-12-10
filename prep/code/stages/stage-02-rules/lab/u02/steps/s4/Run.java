package lab.u02.steps.s4;

import lab.u02.steps.s2.LruPolicy;
import lab.u02.steps.s3.Cache;

/**
 * Step 4. First in, first out, as one small class handed to the same cache. The same
 * four operations as step 1, and keys() printed after the read: that is where the two
 * rules part.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> lru = new Cache<>(2, new LruPolicy<>());
        Cache<String, Integer> fifo = new Cache<>(2, new FifoPolicy<>());
        lru.put("a", 1);
        lru.put("b", 2);
        fifo.put("a", 1);
        fifo.put("b", 2);
        System.out.println("capacity 2, one Cache class, two rules");
        System.out.println("                       LRU       FIFO");
        System.out.println("  put a, put b    keys " + lru.keys() + "    "
                + fifo.keys());
        lru.get("a");
        fifo.get("a");
        String lruRead = lru.keys().toString();
        String fifoRead = fifo.keys().toString();
        System.out.println("  get a           keys " + lruRead + "    " + fifoRead
                + "   the read moved a under LRU only");
        lru.put("c", 3);
        fifo.put("c", 3);
        System.out.println("  put c           keys " + lru.keys() + "    "
                + fifo.keys());
        String lruLost = lru.get("a") == null ? "a" : "b";
        String fifoLost = fifo.get("a") == null ? "a" : "b";
        System.out.println("  who left             " + lruLost + "         " + fifoLost);
        boolean right = lruRead.equals("[b, a]") && fifoRead.equals("[a, b]")
                && lruLost.equals("b") && fifoLost.equals("a");
        System.out.println(right
                ? "VERDICT: PASS  same cache, same operations: LRU evicted " + lruLost
                        + ", FIFO evicted " + fifoLost
                : "VERDICT: FAIL  the rules did not part where the page says");
    }
}
