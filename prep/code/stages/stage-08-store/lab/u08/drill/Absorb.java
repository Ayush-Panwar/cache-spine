import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import repository.Store;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades the fifteen-minute rep: invalidateNamespace(name) on the cache of
 * stage eight. A key is in the namespace when its text starts with the name
 * and a colon: "user:7" is in "user"; "users:7" is not. Seven checks, through
 * the public methods and a store of the grader's own; it stops at the first
 * that does not hold.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 7;
    private static Cache<String, String> shared;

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

    static class Rows implements Store<String, String> {
        final Map<String, String> rows = new TreeMap<>();
        Runnable duringRead;

        public String read(String key) {
            String seen = rows.get(key);
            if (duringRead != null) duringRead.run();
            return seen;
        }

        public void write(String key, String value) {
            rows.put(key, value);
        }

        public void delete(String key) {
            rows.remove(key);
        }
    }

    private static void run() {
        Rows store = new Rows();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10).store(store)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        for (String key : List.of("user:1", "user:2", "users:1", "order:1")) {
            cache.put(key, "v");
        }
        int dropped = cache.invalidateNamespace("user");
        check("it drops the keys of that namespace and says how many",
                dropped == 2 && !cache.containsKey("user:1")
                        && !cache.containsKey("user:2"),
                "it returned " + dropped + ", keys " + cache.keys());
        check("a key of another namespace stays, and so does users:1",
                cache.containsKey("users:1") && cache.containsKey("order:1"),
                "keys " + cache.keys());
        check("the store keeps every row", store.rows.size() == 4,
                "the store holds " + store.rows);
        check("each entry that left was told once, as INVALIDATED",
                heard.size() == 2 && heard.contains("INVALIDATED user:1")
                        && heard.contains("INVALIDATED user:2"),
                "the listener heard " + heard);

        heard.clear();
        int none = cache.invalidateNamespace("nobody");
        check("a namespace with no keys: zero, and nobody told",
                none == 0 && heard.isEmpty() && cache.keys().size() == 2,
                "it returned " + none + ", heard " + heard);

        Rows slow = new Rows();
        Cache<String, String> behind = new CacheBuilder<String, String>()
                .capacity(10).store(slow).writeBehind(100).build();
        behind.put("user:1", "new");
        behind.invalidateNamespace("user");
        String back = behind.get("user:1");
        check("a write that was waiting is not lost when its entry is dropped",
                "new".equals(back), "get user:1 gave " + back
                        + ", the store " + slow.rows);

        Rows truth = new Rows();
        truth.rows.put("user:9", "old");
        truth.duringRead = () -> {
            if ("old".equals(truth.rows.get("user:9"))) {
                truth.rows.put("user:9", "new");
                shared.invalidateNamespace("user");
            }
        };
        shared = new CacheBuilder<String, String>().capacity(10).store(truth)
                .build();
        shared.get("user:9");
        boolean kept = shared.containsKey("user:9");
        String next = shared.get("user:9");
        check("a load in flight for a key of the namespace does not store "
                + "what it read", !kept && "new".equals(next),
                "the cache kept the old value: " + kept + "; the next get "
                        + "gave " + next);
    }
}
