package lab.u03.steps.s4;

import strategies.LfuPolicy;

/**
 * LFU driven by hand, with no cache: a key is removed, and the very next call is
 * evict(). The cache of this stage never makes these two calls in a row. A rule
 * should not depend on that.
 */
public class Lfu {
    public static void main(String[] args) {
        LfuPolicy<String> lfu = new LfuPolicy<>();
        lfu.onInsert("A");
        lfu.onRead("A");
        lfu.onRead("A");
        lfu.onInsert("B");
        System.out.println("A used three times, B once        keys: " + lfu.keys());
        lfu.remove("B");
        System.out.println("remove(B): the lowest bucket is empty  keys: " + lfu.keys());
        boolean threw = false;
        try {
            System.out.println("evict() = " + lfu.evict());
        } catch (RuntimeException e) {
            threw = true;
            System.out.println("evict() threw " + e.getClass().getSimpleName());
        }
        if (args[0].equals("throws")) {
            System.out.println("VERDICT: " + (threw
                ? "PASS evict() after a removal threw, as the page says"
                : "FAIL evict() was expected to throw and did not"));
        } else {
            System.out.println("VERDICT: " + (!threw
                ? "PASS evict() after a removal returned the key that was left"
                : "FAIL evict() threw"));
        }
    }
}
