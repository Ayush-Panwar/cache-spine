package lab.u11.steps.s10;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;
import models.ManualClock;

/**
 * Step 10. The deadline travels with the entry, down and up again. What this
 * version still cannot do is in the next program: it has no lock.
 */
public final class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> down = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), clock,
                event -> heard.add(event.toString()));
        down.put("t", "T", 10);
        down.put("u", "U");
        clock.advance(10);
        String dead = down.get("t");
        Out.line("two levels of one entry each; t has ten ticks to live and is "
                + "handed down");
        Out.line("  10 ticks later get t -> " + dead + "   told: " + heard);
        boolean travels = dead == null && heard.equals(List.of("EXPIRED t=T"));
        heard.clear();

        LeveledCache<String, String> up = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), clock,
                event -> heard.add(event.toString()));
        up.put("t", "T", 10);
        up.put("u", "U");
        clock.advance(9);
        String alive = up.get("t");
        Out.line("again; 9 ticks later get t -> " + alive + ", which moves t up "
                + "to L1 " + up.keys(0));
        clock.advance(1);
        String after = up.get("t");
        Out.line("  1 tick later get t -> " + after + "   told: " + heard
                + ": it came up with the 1 tick it had left, not a fresh 10");
        boolean shown = travels && "T".equals(alive) && after == null
                && heard.equals(List.of("EXPIRED t=T"));
        Out.line(shown
                ? "VERDICT: PASS  handed down, t expired at 10 ticks; moved up at "
                        + "9, it expired 1 tick later"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
