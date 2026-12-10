package lab.u11.drivers;

import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.lang.management.ThreadMXBean;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lab.u11.steps.GateClock;
import lab.u11.steps.Out;
import lab.u11.wrong.PairLockLevels;
import models.LevelSpec;
import services.LeveledCache;

/**
 * A lock per level, run to its failure, beside the one lock of this stage. Two
 * levels of one entry each: u in L1, t in L2. Thread UP reads t, which moves it
 * up. Thread DOWN writes x, which pushes u down. Each is held at the moment it
 * has taken the entry out and is about to store it; then both are let go.
 * Nothing is timed. The deadlock is the JVM's own finding, not this program's.
 */
public final class WrongRun {
    public static void main(String[] args) throws Exception {
        Out.line("two levels of one entry each: u in L1, t in L2. UP reads t; "
                + "DOWN writes x");

        GateClock c1 = new GateClock("carry");
        PairLockLevels<String, String> pair = new PairLockLevels<>(2, 1, c1);
        pair.put("t", "T", 100);
        pair.put("u", "U", 100);
        List<String> dead = race(c1, () -> pair.get("t"),
                () -> pair.put("x", "X", 100), 2);
        Out.line("a lock per level: each move holds the lock of the level it "
                + "takes from, then asks for the next");
        for (String line : dead) Out.line("  " + line);
        Out.line("  the JVM reports " + dead.size() + " threads deadlocked; "
                + "neither operation ever returns");

        GateClock c2 = new GateClock("store");
        LeveledCache<String, String> one = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1, 1), c2, null, null, 5);
        one.put("t", "T", 100);
        one.put("u", "U", 100);
        List<String> none = race(c2, () -> one.get("t"),
                () -> one.put("x", "X", 100), 2);
        Out.line("this stage, one lock around each operation: DOWN waits for UP "
                + "to finish");
        Out.line("  the JVM reports " + none.size() + " threads deadlocked; both "
                + "returned; L1 " + one.keys(0) + " L2 " + one.keys(1));

        boolean shown = dead.size() == 2 && none.isEmpty();
        Out.line(shown
                ? "VERDICT: PASS  a lock per level: 2 threads deadlocked, by the "
                        + "JVM's report; one lock: 0"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    /**
     * Starts UP, waits until the gate holds it, starts DOWN, waits until the gate
     * holds `expect` threads (or DOWN is parked on a lock), and lets them go.
     * Returns one line per deadlocked thread, as the JVM reports them.
     */
    static List<String> race(GateClock clock, Runnable up, Runnable down,
            int expect) throws InterruptedException {
        clock.arm();
        Thread a = new Thread(up, "UP");
        Thread b = new Thread(down, "DOWN");
        a.setDaemon(true);
        b.setDaemon(true);
        a.start();
        while (clock.held() == 0) Thread.onSpinWait();
        b.start();
        while (clock.held() < expect && b.getState() != Thread.State.WAITING) {
            Thread.onSpinWait();
        }
        clock.release();
        ThreadMXBean jvm = ManagementFactory.getThreadMXBean();
        List<String> lines = new ArrayList<>();
        while (true) {
            long[] ids = jvm.findDeadlockedThreads();
            if (ids != null) {
                for (ThreadInfo info : jvm.getThreadInfo(ids)) {
                    // the threads of an earlier race in this JVM are not this one's
                    if (info.getThreadId() != a.getId()
                            && info.getThreadId() != b.getId()) continue;
                    lines.add(info.getThreadName() + " is " + info.getThreadState()
                            + ", waiting for a lock that " + info.getLockOwnerName()
                            + " holds");
                }
                Collections.sort(lines);
                if (!lines.isEmpty()) return lines;
            }
            if (!a.isAlive() && !b.isAlive()) return lines;
            Thread.onSpinWait();
        }
    }
}
