package lab.u11.steps.s14;

import java.util.List;
import lab.u11.steps.Out;
import models.LevelSpec;
import models.ManualClock;

/**
 * Step 14. Each level is told what a read and a write of it cost, counts what it
 * is asked to do, and keeps the last five of each. A get says what it cost.
 */
public final class Run {
    public static void main(String[] args) {
        LevelSpec[] specs = {
            new LevelSpec(2, "LRU", 1, 2),
            new LevelSpec(2, "LRU", 4, 8),
            new LevelSpec(2, "LFU", 16, 32),
        };
        LeveledCache<String, String> cache = new LeveledCache<>(3, i -> specs[i],
                new ManualClock(), null, null, 5);
        Out.line("three levels: a read costs 1, 4, 16 and a write 2, 8, 32");
        cache.put("a", "A");
        long one = cache.lastTime();
        Out.line("  put a                  time " + one + ": one write of L1");
        cache.put("b", "B");
        cache.put("c", "C");
        long push = cache.lastTime();
        Out.line("  put c, L1 is full      time " + push + ": a write of L1 and, "
                + "for its victim, a write of L2");
        cache.put("d", "D");
        cache.put("e", "E");
        cache.get("e");
        long top = cache.lastTime();
        Out.line("  get e, which is in L1  time " + top + ": one read");
        cache.get("a");
        long deep = cache.lastTime();
        Out.line("  get a, which is in L3  time " + deep + ": reads of 1, 4 and "
                + "16, then writes of 2, 8 and 32 as a moves up and two victims "
                + "move down");
        List<String> report = cache.report();
        Out.line("per level: filled / capacity, and the average time of the last "
                + "5 reads and writes");
        for (String line : report) Out.line("  " + line);
        boolean shown = one == 2 && push == 10 && top == 1 && deep == 63
                && report.size() == 3;
        Out.line(shown
                ? "VERDICT: PASS  times 2, 10, 1 and 63; 3 levels reported"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
