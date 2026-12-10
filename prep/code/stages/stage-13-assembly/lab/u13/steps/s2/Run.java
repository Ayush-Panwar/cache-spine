package lab.u13.steps.s2;

import repository.MapStore;

/**
 * Step 2: the same four configurations, and the builder now has validate(). Each
 * asks for a background sweeper too, so a cache that came to exist would leave a
 * thread behind: the count of those threads says whether any cache was made.
 */
public class Run {
    static int refused;
    static int built;

    public static void main(String[] args) {
        System.out.println("the builder with validate(), the same four "
                + "configurations");
        refuse("writeBehind(3), no store", new CacheBuilder<String, String>()
                .capacity(2).sweepEvery(1000).writeBehind(3));
        refuse("recomputeDependents(), no loader", new CacheBuilder<String, String>()
                .capacity(4).sweepEvery(1000).recomputeDependents());
        refuse("rememberAbsent(5), no loader", new CacheBuilder<String, String>()
                .capacity(2).sweepEvery(1000).rememberAbsent(5));
        refuse("pinning(), no capacity", new CacheBuilder<String, String>()
                .sweepEvery(1000).pinning());
        int sweepers = sweepers();
        System.out.println("  refused " + refused + " of 4; sweeper threads left "
                + "running: " + sweepers);

        System.out.println("the neighbour of each, which does mean something");
        accept("writeBehind(3), a store", new CacheBuilder<String, String>()
                .capacity(2).store(new MapStore<>()).writeBehind(3));
        accept("recomputeDependents(), a loader", new CacheBuilder<String, String>()
                .capacity(4).loader(key -> key).recomputeDependents());
        accept("rememberAbsent(5), a store to read through",
                new CacheBuilder<String, String>().capacity(2)
                        .store(new MapStore<>()).rememberAbsent(5));
        accept("pinning(), capacity 2", new CacheBuilder<String, String>()
                .capacity(2).pinning());
        accept("no option at all", new CacheBuilder<String, String>());
        System.out.println("  built " + built + " of 5");

        System.out.println(refused == 4 && sweepers == 0 && built == 5
                ? "VERDICT: PASS  4 of 4 refused before a cache existed, 0 sweeper "
                        + "threads; 5 of 5 others built"
                : "VERDICT: FAIL  refused " + refused + ", sweepers " + sweepers
                        + ", built " + built);
    }

    private static int sweepers() {
        int count = 0;
        for (Thread thread : Thread.getAllStackTraces().keySet()) {
            if (thread.getName().equals("cache-sweeper")) count++;
        }
        return count;
    }

    private static void refuse(String what, CacheBuilder<String, String> builder) {
        try {
            builder.build();
            System.out.println("  " + what + ": built");
        } catch (IllegalStateException no) {
            refused++;
            System.out.println("  " + what + ": refused");
            System.out.println("      \"" + no.getMessage() + "\"");
        }
    }

    private static void accept(String what, CacheBuilder<String, String> builder) {
        try {
            builder.build().close();
            built++;
            System.out.println("  " + what + ": built");
        } catch (IllegalStateException no) {
            System.out.println("  " + what + ": refused, \"" + no.getMessage()
                    + "\"");
        }
    }
}
