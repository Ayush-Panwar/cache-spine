package lab.u05.steps.s8;

import java.util.ArrayList;
import java.util.List;
import models.Node;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/**
 * Step 8. An unlock that is not the last one. The eviction rule is the caller's code
 * that DOES run under the lock. Here a rule reads the cache back when it is told of a
 * new entry: a public method called while the lock is already held. On step 7's
 * cache that inner call delivers, and the listener runs under the lock, in the
 * middle of a put. Run from the stage root.
 */
public final class Run {
    /** Least recently used, and it reads the cache when a node is inserted. */
    private static final class Nosy implements EvictionPolicy<String, String> {
        private final EvictionPolicy<String, String> inner = new LruPolicy<>();
        Runnable readBack = () -> { };

        @Override
        public void onInsert(Node<String, String> node) {
            inner.onInsert(node);
            readBack.run();
        }

        @Override
        public void onAccess(Node<String, String> node) {
            inner.onAccess(node);
        }

        @Override
        public void onRemove(Node<String, String> node) {
            inner.onRemove(node);
        }

        @Override
        public Iterable<Node<String, String>> coldFirst() {
            return inner.coldFirst();
        }
    }

    public static void main(String[] args) {
        System.out.println("step 7's cache, capacity 1, a rule that calls"
                + " containsKey when it is told of an insert");
        List<String> seen7 = new ArrayList<>();
        List<lab.u05.steps.s7.Cache<String, String>> self7 = new ArrayList<>();
        Nosy nosy7 = new Nosy();
        lab.u05.steps.s7.Cache<String, String> old =
                new lab.u05.steps.s7.CacheBuilder<String, String>()
                        .capacity(1).policy(() -> nosy7)
                        .listener(event -> {
                            lab.u05.steps.s7.Cache<String, String> c = self7.get(0);
                            seen7.add(event + ": inserts " + c.stats().inserts
                                    + ", live " + c.size() + ", left "
                                    + c.stats().left());
                        })
                        .build();
        self7.add(old);
        nosy7.readBack = () -> old.containsKey("a");
        old.put("a", "1");
        old.put("b", "2");
        System.out.println("  put a, put b. The listener, when called, saw:");
        System.out.println("    " + seen7.get(0));

        System.out.println("step 8: deliver only when this thread holds the lock no"
                + " more");
        List<String> seen = new ArrayList<>();
        List<Cache<String, String>> self = new ArrayList<>();
        Nosy nosy = new Nosy();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(1).policy(() -> nosy)
                .listener(event -> {
                    Cache<String, String> c = self.get(0);
                    seen.add(event + ": inserts " + c.stats().inserts + ", live "
                            + c.size() + ", left " + c.stats().left());
                })
                .build();
        self.add(cache);
        nosy.readBack = () -> cache.containsKey("a");
        cache.put("a", "1");
        cache.put("b", "2");
        System.out.println("  put a, put b. The listener, when called, saw:");
        System.out.println("    " + seen.get(0));

        boolean right = seen7.size() == 1 && seen.size() == 1
                && seen7.get(0).equals("EVICTED a=1: inserts 1, live 1, left 1")
                && seen.get(0).equals("EVICTED a=1: inserts 2, live 1, left 1");
        System.out.println(right
                ? "VERDICT: PASS  no guard: the listener saw 1 = 1 + 1 inside the"
                        + " put; guard: 2 = 1 + 1"
                : "VERDICT: FAIL  step 8 did not behave as the page says");
    }
}
