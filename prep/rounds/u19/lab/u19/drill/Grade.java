import java.lang.reflect.Constructor;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import services.Cache;

/**
 * The oracle of the dependency round. One block per requirement line, each on a
 * fresh cache, through the public methods only:
 *
 *   new Cache<>(capacity)   get   put   size   addDependency(child, parent)
 *   order(key)              and, for the follow-up, new Cache<>(capacity, true)
 *
 * A refusal is any RuntimeException. order(key) may be ANY valid order: the check
 * is that it holds exactly the entries computed from key, each after everything
 * it is computed from. lab/u19/run-all.sh records its run on the model answer in
 * lab/u19/runs/grade-model.txt.
 */
public class Grade {
    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private interface Block {
        void run() throws Exception;
    }

    private static int passed;
    private static long operations;

    public static void main(String[] args) {
        System.out.println("The oracle: one block per requirement line,"
                + " through the public methods only.");
        int required = 0;
        required += line("R1", "an LRU cache: a miss is null; a read and an"
                + " update are uses", Grade::lru);
        required += line("R2", "a dependency needs both entries in the cache",
                Grade::bothLive);
        required += line("R3", "a cycle is refused and nothing changes; a"
                + " diamond is not a cycle", Grade::cycle);
        required += line("R4", "order(key): all that is computed from key,"
                + " parents first", Grade::order);
        required += line("R5", "a value changes: what was computed from it"
                + " leaves; it stays", Grade::change);
        required += line("R6", "an entry that leaves takes its dependents and"
                + " its edges", Grade::leave);
        long before = operations;
        required += line("R7", "random operations against a model, four seeds",
                () -> random(false, new long[] {11, 12, 13, 14}));
        long cascadeOps = operations - before;
        int needed = 7;

        System.out.println("The follow-up, asked late in the hour (reported,"
                + " not part of the verdict):");
        int extra = 0;
        if (guarded(3) == null) {
            System.out.println("  F1  not built: no constructor Cache(int,"
                    + " boolean)");
            System.out.println("  F2  not built");
        } else {
            extra += line("F1", "skipParents: an entry with live dependents is"
                    + " not the victim", Grade::skip);
            extra += line("F2", "random operations against a model, two seeds",
                    () -> random(true, new long[] {21, 22}));
        }
        System.out.println("operations in R7: " + cascadeOps);
        System.out.println(required == needed
                ? "VERDICT: PASS  " + required + " of " + needed
                        + " requirement lines; follow-up " + extra + " of 2"
                : "VERDICT: FAIL  " + required + " of " + needed
                        + " requirement lines; follow-up " + extra + " of 2");
    }

    private static int line(String id, String what, Block block) {
        String result;
        try {
            block.run();
            result = "PASS";
        } catch (Wrong e) {
            result = "FAIL  " + e.getMessage();
        } catch (Throwable e) {
            result = "FAIL  it threw " + e;
        }
        System.out.println("  " + id + "  " + what);
        System.out.println("      " + result);
        return result.equals("PASS") ? 1 : 0;
    }

    // ------------------------------------------------------------ the blocks

    private static void lru() {
        Cache<String, String> c = new Cache<>(2);
        same("get(a) on an empty cache", null, c.get("a"));
        c.put("a", "1");
        c.put("b", "2");
        same("get(a)", "1", c.get("a"));
        c.put("c", "3");
        same("after a b, a read of a, then c at capacity 2: get(b)", null,
                c.get("b"));
        same("and get(a)", "1", c.get("a"));
        same("and size()", 2, c.size());
        c.put("c", "33");
        same("after an update of c: size()", 2, c.size());
        c.put("d", "4");
        same("an update is a use, so a left, not c: get(c)", "33", c.get("c"));
        same("and get(a)", null, c.get("a"));
    }

    private static void bothLive() {
        Cache<String, String> c = new Cache<>(4);
        c.put("a", "1");
        refused("addDependency(a, ghost), ghost not in the cache",
                () -> c.addDependency("a", "ghost"));
        refused("addDependency(ghost, a), ghost not in the cache",
                () -> c.addDependency("ghost", "a"));
        c.put("ghost", "2");
        c.put("a", "11");
        same("ghost is put later; then a is updated: get(ghost)", "2",
                c.get("ghost"));
    }

    private static void cycle() {
        Cache<String, String> c = new Cache<>(8);
        for (String k : new String[] {"a", "b", "c", "d"}) c.put(k, k);
        refused("addDependency(a, a)", () -> c.addDependency("a", "a"));
        c.addDependency("b", "a");
        refused("b depends on a; addDependency(a, b)",
                () -> c.addDependency("a", "b"));
        c.addDependency("c", "b");
        refused("c depends on b, b on a; addDependency(a, c)",
                () -> c.addDependency("a", "c"));
        same("after the refusals: size()", 4, c.size());
        same("after the refusals: order(a)", "[b, c]", "" + c.order("a"));
        same("after the refusals: order(c)", "[]", "" + c.order("c"));
        // a diamond: d is computed from b and from c, both below a
        c.addDependency("d", "b");
        c.addDependency("d", "c");
        same("a diamond (d from b and from c) is accepted: order(a)",
                "[b, c, d]", "" + c.order("a"));
    }

    private static void order() {
        Cache<String, String> c = new Cache<>(8);
        Model m = new Model(8, false);
        for (String k : new String[] {"a", "b", "c", "d", "e", "x"}) {
            c.put(k, k);
            m.put(k, k);
        }
        String[][] edges = {{"b", "a"}, {"c", "a"}, {"d", "c"}, {"d", "b"},
            {"e", "d"}, {"e", "a"}};
        for (String[] e : edges) {
            c.addDependency(e[0], e[1]);
            m.add(e[0], e[1]);
        }
        for (String k : new String[] {"a", "b", "c", "d", "e", "x", "nobody"}) {
            valid(m, k, c.order(k));
        }
    }

    private static void change() {
        Cache<String, String> c = new Cache<>(8);
        for (String k : new String[] {"a", "b", "c", "d"}) c.put(k, k);
        c.addDependency("b", "a");
        c.addDependency("c", "b");
        c.put("c", "c2");
        same("c depends on b, b on a. c is updated: get(b)", "b", c.get("b"));
        same("and get(a)", "a", c.get("a"));
        c.put("b", "b2");
        same("b is updated: get(c)", null, c.get("c"));
        same("and get(b)", "b2", c.get("b"));
        same("and order(a), because b still depends on a", "[b]",
                "" + c.order("a"));
        c.put("c", "c3");
        c.put("a", "a2");
        same("c is put again, then a is updated: get(b)", null, c.get("b"));
        same("c came back with no edges: get(c)", "c3", c.get("c"));
        same("and get(a)", "a2", c.get("a"));
        same("and get(d), which nothing touched", "d", c.get("d"));
        same("and size()", 3, c.size());
    }

    private static void leave() {
        Cache<String, String> c = new Cache<>(3);
        c.put("a", "1");
        c.put("b", "2");
        c.put("c", "3");
        c.addDependency("b", "a");
        same("a read of the dependent b", "2", c.get("b"));
        c.put("d", "4");
        same("a b c, b depends on a, b is read, then d at capacity 3: a is"
                + " still the coldest and leaves: get(a)", null, c.get("a"));
        same("and b leaves with it: get(b)", null, c.get("b"));
        same("and size()", 2, c.size());
        c.put("a", "5");
        c.put("b", "6");
        c.put("a", "7");
        same("a and b are put again, then a is updated. The old edge left"
                + " with them: get(b)", "6", c.get("b"));
        same("and order(a)", "[]", "" + c.order("a"));
    }

    private static void skip() {
        Cache<String, String> c = guarded(3);
        c.put("a", "1");
        c.put("b", "2");
        c.put("c", "3");
        c.addDependency("b", "a");
        c.put("d", "4");
        same("a b c, b depends on a, then d at capacity 3: a is guarded, so b"
                + " leaves: get(b)", null, c.get("b"));
        same("and size()", 3, c.size());
        same("and order(a), now that b is gone", "[]", "" + c.order("a"));
        c.put("e", "5");
        same("a has no dependents now and is the coldest; e arrives: get(a)",
                null, c.get("a"));
        same("and get(c)", "3", c.get("c"));
    }

    private static void random(boolean skip, long[] seeds) {
        String[] keys = "k0 k1 k2 k3 k4 k5 k6 k7 k8 k9 k10 k11".split(" ");
        for (long seed : seeds) {
            Random r = new Random(seed);
            int capacity = 4 + r.nextInt(4);
            Cache<String, String> c = skip ? guarded(capacity)
                    : new Cache<>(capacity);
            Model m = new Model(capacity, skip);
            for (int i = 1; i <= 5000; i++) {
                operations++;
                String key = keys[r.nextInt(keys.length)];
                String at = "seed " + seed + ", operation " + i + ": ";
                int dice = r.nextInt(100);
                if (dice < 40) {
                    String value = "v" + i;
                    c.put(key, value);
                    m.put(key, value);
                } else if (dice < 65) {
                    same(at + "get(" + key + ")", m.get(key), c.get(key));
                } else if (dice < 90) {
                    String parent = keys[r.nextInt(keys.length)];
                    boolean accepted = m.add(key, parent);
                    String call = at + "addDependency(" + key + ", " + parent
                            + ")";
                    if (accepted) {
                        c.addDependency(key, parent);
                    } else {
                        refused(call, () -> c.addDependency(key, parent));
                    }
                } else {
                    valid(m, key, c.order(key));
                }
                same(at + "size()", m.lru.size(), c.size());
            }
            for (String key : keys) {
                same("seed " + seed + ", at the end: get(" + key + ")",
                        m.get(key), c.get(key));
            }
        }
    }

    // ------------------------------------------------------------ helpers

    @SuppressWarnings("unchecked")
    private static Cache<String, String> guarded(int capacity) {
        try {
            Constructor<?> two = Cache.class.getConstructor(int.class,
                    boolean.class);
            return (Cache<String, String>) two.newInstance(capacity, true);
        } catch (ReflectiveOperationException e) {
            return null;
        }
    }

    private static void same(String what, Object expected, Object got) {
        if (expected == null ? got != null : !expected.equals(got)) {
            throw new Wrong(what + ": expected " + expected + ", got " + got);
        }
    }

    private static void refused(String what, Runnable call) {
        try {
            call.run();
        } catch (RuntimeException e) {
            return;
        }
        throw new Wrong(what + ": accepted; it must be refused");
    }

    /** Is `got` exactly what is computed from key, each after its parents? */
    private static void valid(Model m, String key, List<String> got) {
        Set<String> below = m.below(key);
        String what = "order(" + key + ") = " + got + ": ";
        if (got == null) throw new Wrong(what + "null");
        if (new HashSet<>(got).size() != got.size()) {
            throw new Wrong(what + "an entry appears twice");
        }
        if (!below.equals(new HashSet<>(got))) {
            throw new Wrong(what + "expected exactly the entries " + below);
        }
        for (int i = 0; i < got.size(); i++) {
            for (String parent : m.parents.getOrDefault(got.get(i), Set.of())) {
                if (below.contains(parent) && got.indexOf(parent) > i) {
                    throw new Wrong(what + got.get(i) + " comes before "
                            + parent + ", which it is computed from");
                }
            }
        }
    }

    /** What the cache must do, written the slow and obvious way. */
    private static final class Model {
        final int capacity;
        final boolean skip;
        // access order: the least recently used key is first
        final LinkedHashMap<String, String> lru = new LinkedHashMap<>(16, 0.75f,
                true);
        final Map<String, Set<String>> parents = new HashMap<>();
        final Map<String, Set<String>> children = new HashMap<>();

        Model(int capacity, boolean skip) {
            this.capacity = capacity;
            this.skip = skip;
        }

        String get(String key) {
            return lru.get(key);
        }

        void put(String key, String value) {
            if (lru.containsKey(key)) {
                lru.put(key, value);
                for (String dependent : below(key)) drop(dependent);
                return;
            }
            if (lru.size() == capacity) {
                for (String candidate : new ArrayList<>(lru.keySet())) {
                    if (skip && children.containsKey(candidate)) continue;
                    drop(candidate);
                    break;
                }
            }
            lru.put(key, value);
        }

        boolean add(String child, String parent) {
            if (!lru.containsKey(child) || !lru.containsKey(parent)) return false;
            if (child.equals(parent) || below(child).contains(parent)) {
                return false;
            }
            parents.computeIfAbsent(child, k -> new HashSet<>()).add(parent);
            children.computeIfAbsent(parent, k -> new HashSet<>()).add(child);
            return true;
        }

        /** Everything computed from key, directly or not. */
        Set<String> below(String key) {
            Set<String> below = new LinkedHashSet<>();
            List<String> todo = new ArrayList<>(List.of(key));
            while (!todo.isEmpty()) {
                String next = todo.remove(todo.size() - 1);
                for (String child : children.getOrDefault(next, Set.of())) {
                    if (below.add(child)) todo.add(child);
                }
            }
            return below;
        }

        void drop(String key) {
            if (!lru.containsKey(key)) return;
            lru.remove(key);
            List<String> dependents = new ArrayList<>(
                    children.getOrDefault(key, Set.of()));
            children.remove(key);
            for (String child : dependents) unlink(parents, child, key);
            for (String parent : parents.getOrDefault(key, Set.of())) {
                unlink(children, parent, key);
            }
            parents.remove(key);
            for (String child : dependents) drop(child);
        }

        private void unlink(Map<String, Set<String>> side, String from,
                String to) {
            Set<String> set = side.get(from);
            if (set == null) return;
            set.remove(to);
            if (set.isEmpty()) side.remove(from);
        }
    }
}
