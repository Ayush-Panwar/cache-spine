package lab.u13.steps.s1;

import java.util.ArrayList;
import java.util.List;

/**
 * Step 1: the builder as unit twelve left it, asked for four configurations that
 * cannot mean anything. Each is built, used, and what it did is printed.
 */
public class Run {
    static int built;
    static int silent;

    public static void main(String[] args) {
        System.out.println("unit twelve's builder, four configurations that mean "
                + "nothing");

        // 1. write-behind, and no store to write to
        Cache<String, String> c1 = build("writeBehind(3), no store",
                new CacheBuilder<String, String>().capacity(2).writeBehind(3));
        if (c1 != null) {
            use("put a, put b, flush", () -> {
                c1.put("a", "1");
                c1.put("b", "2");
                c1.flush();
                return "keys " + c1.keys() + ", queued for the store "
                        + c1.audit().queued;
            });
        }

        // 2. recompute what depends on a changed key, and no loader to compute with
        Cache<String, String> c2 = build("recomputeDependents(), no loader",
                new CacheBuilder<String, String>().capacity(4)
                        .recomputeDependents());
        if (c2 != null) {
            use("total depends on price; put price again", () -> {
                c2.put("price", "10");
                c2.put("total", "12");
                c2.addDependency("total", "price");
                c2.put("price", "20");
                return "keys " + c2.keys() + "   total: dropped";
            });
        }

        // 3. remember an absence, and no loader that could find one
        Cache<String, String> c3 = build("rememberAbsent(5), no loader",
                new CacheBuilder<String, String>().capacity(2).rememberAbsent(5));
        if (c3 != null) {
            use("get none, get none", () -> {
                c3.get("none");
                c3.get("none");
                return "keys " + c3.keys() + ", misses " + c3.stats().misses
                        + "   nothing was remembered";
            });
        }

        // 4. pinning, on a cache that never evicts
        Cache<String, String> c4 = build("pinning(), no capacity",
                new CacheBuilder<String, String>().pinning());
        if (c4 != null) {
            use("put a, pin a, 1000 more puts", () -> {
                c4.put("a", "1");
                boolean pinned = c4.pin("a");
                for (int i = 0; i < 1000; i++) c4.put("k" + i, "v");
                return "pin said " + pinned + ", size " + c4.size() + ", evicted "
                        + c4.stats().left();
            });
        }

        System.out.println("built " + built + " of 4; told the caller nothing in "
                + silent + " of 4");
        System.out.println(built == 4 && silent == 4
                ? "VERDICT: PASS  all 4 meaningless configurations were built, and "
                        + "none said a word"
                : "VERDICT: FAIL  the run did not show what the page describes: "
                        + "built " + built + ", silent " + silent);
    }

    private static Cache<String, String> build(String what,
            CacheBuilder<String, String> builder) {
        try {
            Cache<String, String> cache = builder.build();
            built++;
            System.out.println("  " + what + ": built");
            return cache;
        } catch (RuntimeException refused) {
            System.out.println("  " + what + ": refused, " + refused.getMessage());
            return null;
        }
    }

    private interface Use {
        String run();
    }

    private static void use(String what, Use use) {
        List<String> said = new ArrayList<>();
        try {
            said.add(use.run());
            silent++;
        } catch (RuntimeException thrown) {
            said.add("threw " + thrown);
        }
        System.out.println("      " + what + " -> " + said.get(0));
    }
}
