import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import models.ManualClock;
import models.Node;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/**
 * Grades a rebuilt stage six through what a caller can see and nothing else: the
 * builder with its weigher, put, get, peek, keys, size, stats().rejected and what
 * the listener is told. It never reads a weight out of the cache: it knows the
 * weigher it handed in and adds up for itself. Ten checks; it stops at the first
 * one that does not hold and says which.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 10;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (RuntimeException thrown) {
            System.out.println("  NOT YET  the cache threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    /** Least recently used, except that it never offers the keys it keeps. */
    private static final class Keeps implements EvictionPolicy<String, String> {
        private final LruPolicy<String, String> inner = new LruPolicy<>();
        private final Set<String> kept = new HashSet<>();

        Keeps(String... keys) {
            for (String key : keys) kept.add(key);
        }

        public void onInsert(Node<String, String> node) {
            inner.onInsert(node);
        }

        public void onAccess(Node<String, String> node) {
            inner.onAccess(node);
        }

        public void onRemove(Node<String, String> node) {
            inner.onRemove(node);
        }

        public Iterable<Node<String, String>> coldFirst() {
            List<Node<String, String>> offered = new ArrayList<>();
            for (Node<String, String> node : inner.coldFirst()) {
                if (!kept.contains(node.key)) offered.add(node);
            }
            return offered;
        }
    }

    private static CacheBuilder<String, String> bytes(List<String> heard) {
        return new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()));
    }

    private static Cache<String, String> three(List<String> heard,
            String... kept) {
        Cache<String, String> cache = bytes(heard)
                .policy(() -> new Keeps(kept)).build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        return cache;
    }

    private static void run() {
        check("1 no weigher: new Cache(n) counts entries (20,000 "
                + "operations against a LinkedHashMap)", model() == null,
                String.valueOf(model()));

        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = three(heard);
        cache.put("d", "ddddd");
        check("2 one put makes as much room as it needs: two entries leave",
                cache.keys().toString().equals("[c, d]"),
                "budget 10, a b c of 3, put d of 5: keys " + cache.keys()
                        + ", expected [c, d]");
        check("3 every one of those exits is told, once, coldest first",
                heard.toString().equals("[EVICTED a=aaa, EVICTED b=bbb]"),
                "the listener heard " + heard);

        heard.clear();
        cache.put("big", "xxxxxxxxxxx");
        check("4 a value heavier than the whole budget is refused and nothing "
                + "changes", cache.keys().toString().equals("[c, d]")
                && heard.isEmpty() && cache.get("big") == null
                && cache.stats().rejected == 1,
                "keys " + cache.keys() + ", told " + heard + ", rejected "
                        + cache.stats().rejected);

        heard.clear();
        cache = three(heard);
        cache.put("a", "aaaaaaaa");
        check("5 an update that grows the coldest entry evicts the others, "
                + "never itself", "aaaaaaaa".equals(cache.peek("a"))
                && cache.keys().toString().equals("[a]")
                && !heard.contains("EVICTED a=aaa"),
                "keys " + cache.keys() + ", a is " + cache.peek("a")
                        + ", told " + heard);

        heard.clear();
        cache = three(heard);
        cache.put("b", "b");
        cache.put("d", "ddddd");
        check("6 an update that shrinks gives its bytes back",
                cache.keys().toString().equals("[c, b, d]"),
                "a b c of 3, b shrunk to 1, put d of 5 needs only a gone: keys "
                        + cache.keys());

        heard.clear();
        cache = three(heard, "c");
        cache.put("d", "dddddddd");
        check("7 a put the rule cannot make room for is refused with the cache "
                + "as it was", "aaa".equals(cache.peek("a"))
                && "bbb".equals(cache.peek("b")) && "ccc".equals(cache.peek("c"))
                && heard.isEmpty() && cache.stats().rejected == 1
                && cache.peek("d") == null,
                "the rule keeps c; put d of 8: a, b, c are now "
                        + cache.peek("a") + ", " + cache.peek("b") + ", "
                        + cache.peek("c") + ", told " + heard + ", rejected "
                        + cache.stats().rejected);
        heard.clear();
        cache.put("b", "bbbbbbbb");
        check("8 the same for an update that grows: refused, the old value "
                + "stays", "bbb".equals(cache.peek("b")) && heard.isEmpty()
                && cache.stats().rejected == 2,
                "b is " + cache.peek("b") + ", told " + heard + ", rejected "
                        + cache.stats().rejected);

        heard.clear();
        ManualClock clock = new ManualClock();
        cache = bytes(heard).clock(clock).build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("t", "tttt", 5);
        clock.advance(5);
        cache.put("e", "eeee");
        check("9 the expired give their bytes back before a live entry is "
                + "evicted", heard.toString().equals("[EXPIRED t=tttt]")
                && cache.keys().toString().equals("[a, b, e]"),
                "keys " + cache.keys() + ", told " + heard);

        String wrong = random();
        check("10 20,000 random operations: never over the budget, and a "
                + "refused put changes nothing", wrong == null,
                String.valueOf(wrong));
    }

    /** new Cache(capacity) against a LinkedHashMap in access order. */
    private static String model() {
        final int capacity = 4;
        Cache<Integer, Integer> cache = new Cache<>(capacity);
        LinkedHashMap<Integer, Integer> model = new LinkedHashMap<>(16, 0.75f,
                true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<Integer, Integer> e) {
                return size() > capacity;
            }
        };
        Random random = new Random(61);
        for (int i = 0; i < 20000; i++) {
            int key = random.nextInt(12);
            if (random.nextInt(3) == 0) {
                Integer mine = cache.get(key);
                Integer theirs = model.get(key);
                if (mine == null ? theirs != null : !mine.equals(theirs)) {
                    return "operation " + i + ": get " + key + " gave " + mine
                            + ", expected " + theirs;
                }
            } else {
                cache.put(key, i);
                model.put(key, i);
            }
            if (!cache.keys().equals(new ArrayList<>(model.keySet()))) {
                return "operation " + i + ": keys " + cache.keys()
                        + ", expected " + model.keySet();
            }
        }
        return null;
    }

    /** Weights 1 to 4 under a budget of 12; one value in fifty weighs 20. */
    private static String random() {
        final int budget = 12;
        Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                .capacity(budget)
                .weigher((key, value) -> value)
                .build();
        Random random = new Random(62);
        for (int i = 0; i < 20000; i++) {
            int key = random.nextInt(10);
            if (random.nextInt(4) == 0) {
                cache.get(key);
                continue;
            }
            int weight = random.nextInt(50) == 0 ? 20 : 1 + random.nextInt(4);
            List<Integer> before = cache.keys();
            Integer old = cache.peek(key);
            long rejected = cache.stats().rejected;
            cache.put(key, weight);
            boolean refused = cache.stats().rejected > rejected;
            if (refused != (weight > budget)) {
                return "operation " + i + ": a put of weight " + weight
                        + " under a budget of " + budget + " was "
                        + (refused ? "refused" : "stored");
            }
            if (refused && (!cache.keys().equals(before)
                    || (old == null ? cache.peek(key) != null
                            : !old.equals(cache.peek(key))))) {
                return "operation " + i + ": a refused put changed the cache "
                        + "from " + before + " to " + cache.keys();
            }
            if (!refused && !Integer.valueOf(weight).equals(cache.peek(key))) {
                return "operation " + i + ": a put that was not refused is "
                        + "not readable";
            }
            long held = 0;
            for (Integer k : cache.keys()) held += cache.peek(k);
            if (held > budget) {
                return "operation " + i + ": the cache holds " + held
                        + " under a budget of " + budget;
            }
        }
        return null;
    }
}
