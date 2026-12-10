package lab.u10.drivers;

import lab.u10.steps.Out;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lab.oracle.Invariants;
import lab.u10.wrong.HidesParents;
import services.Cache;
import services.CacheBuilder;
import strategies.FifoPolicy;
import strategies.LruPolicy;

/**
 * The wrong version beside the stage's: a guard that leaves the parents out of
 * coldFirst(), against the guard that answers protects(). The same six operations
 * on each; after each, what keys() lists, how many entries the map holds, whether
 * base is still there, and what the sheet says. The wrong guard has no graph to
 * ask, so this program tells it which keys are parents, and stops telling it when
 * the dependent is removed.
 */
public final class WrongRun {
    private static int broken;
    private static final Set<String> PARENTS = new HashSet<>();

    public static void main(String[] args) {
        Out.line("WRONG: a parent is left out of coldFirst()");
        Cache<String, Integer> wrong = new CacheBuilder<String, Integer>()
                .capacity(3)
                .policy(() -> new HidesParents<>(new LruPolicy<String, Integer>(),
                        PARENTS::contains))
                .build();
        broken = 0;
        boolean wrongHolds = drive(wrong);
        int wrongBroken = broken;

        Out.line("THIS STAGE: skipParents(), the guard answers "
                + "protects()");
        Cache<String, Integer> right = new CacheBuilder<String, Integer>()
                .capacity(3).skipParents().build();
        broken = 0;
        boolean rightHolds = drive(right);
        int rightBroken = broken;

        boolean shown = wrongBroken > 0 && rightBroken == 0 && wrongHolds
                && !rightHolds;
        Out.line(shown
                ? "VERDICT: PASS  wrong guard: sheet broken after " + wrongBroken
                        + " of 6, base stuck; this stage: " + rightBroken
                        + ", base evicted"
                : "VERDICT: FAIL  wrong broke " + wrongBroken + " (holds base: "
                        + wrongHolds + "), this stage broke " + rightBroken
                        + " (holds base: " + rightHolds + ")");
    }

    /** The same six operations on either cache. True if base is held at the end. */
    private static boolean drive(Cache<String, Integer> cache) {
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        PARENTS.add("base");
        cache.get("derived");
        show(cache, "3 puts, derived from base");
        cache.put("new", 4);
        show(cache, "put new");
        cache.setPolicy(new FifoPolicy<>());
        show(cache, "setPolicy(FIFO)");
        cache.remove("derived");
        PARENTS.remove("base");
        show(cache, "remove derived");
        cache.put("x", 5);
        cache.put("y", 6);
        show(cache, "put x, put y");
        cache.put("z", 7);
        show(cache, "put z");
        return cache.peek("base") != null;
    }

    private static void show(Cache<String, Integer> cache, String op) {
        List<String> sheet = Invariants.check(cache.audit());
        if (!sheet.isEmpty()) broken++;
        Out.line(String.format("  %-26s keys() %-20s size %d  base held: %-5s",
                op, cache.keys(), cache.size(), cache.peek("base") != null));
        Out.line("      sheet " + sheet);
    }
}
