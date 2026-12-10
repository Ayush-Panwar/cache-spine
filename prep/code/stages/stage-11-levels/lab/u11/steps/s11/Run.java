package lab.u11.steps.s11;

import java.util.function.Function;
import lab.u11.steps.GateClock;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 11. The same forced interleaving on the cache of step 10, which has no
 * lock, and on this step's. Thread A reads t, which sits in L2: it takes t out
 * of L2 and is held there, before it stores t in L1. Thread B then reads t.
 * Nothing is timed: A is held by a gate, and B is watched until it has either
 * finished or is parked on a lock.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Out.line("two levels of one entry each; t is in L2; thread A reads t and "
                + "is held half way through the move up");

        GateClock c10 = new GateClock("store");
        lab.u11.steps.s10.LeveledCache<String, String> without =
                new lab.u11.steps.s10.LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), c10, null);
        without.put("t", "T", 100);
        without.put("u", "U");
        String[] first = race(c10, without::get);
        Out.line("step 10, no lock");
        Out.line("  while A is held, B's get t -> " + first[0] + "   (B "
                + first[1] + ")");
        Out.line("  after A goes on: L1 " + without.keys(0) + " L2 "
                + without.keys(1));

        GateClock c11 = new GateClock("store");
        LeveledCache<String, String> with = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), c11, null);
        with.put("t", "T", 100);
        with.put("u", "U");
        String[] second = race(c11, with::get);
        Out.line("this step, one lock around each operation");
        Out.line("  while A is held, B " + second[1] + "; after A goes on, B's "
                + "get t -> " + second[0]);
        Out.line("  L1 " + with.keys(0) + " L2 " + with.keys(1));

        boolean shown = first[0] == null && first[1].equals("finished")
                && "T".equals(second[0]) && second[1].equals("waited for the lock");
        Out.line(shown
                ? "VERDICT: PASS  without the lock B saw t in 0 levels; with it B "
                        + "waited and read T"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    /** Returns what B read, and whether B finished or waited while A was held. */
    static String[] race(GateClock clock, Function<String, String> get)
            throws InterruptedException {
        clock.arm();
        Thread a = new Thread(() -> get.apply("t"), "A");
        a.setDaemon(true);
        a.start();
        while (clock.held() == 0) Thread.onSpinWait();
        String[] read = new String[1];
        Thread b = new Thread(() -> read[0] = get.apply("t"), "B");
        b.setDaemon(true);
        b.start();
        String what;
        while (true) {
            Thread.State state = b.getState();
            if (state == Thread.State.TERMINATED) {
                what = "finished";
                break;
            }
            if (state == Thread.State.WAITING) {
                what = "waited for the lock";
                break;
            }
            Thread.onSpinWait();
        }
        clock.release();
        a.join();
        b.join();
        return new String[] {read[0], what};
    }
}
