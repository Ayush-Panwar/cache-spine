package lab.u11.steps.s9;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;
import models.ManualClock;

/**
 * Step 9. An entry with ten ticks to live expires in L1. Then what is wrong: an
 * entry that is handed down arrives below with no deadline, and lives for ever.
 */
public final class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> stays = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), clock,
                event -> heard.add(event.toString()));
        stays.put("t", "T", 10);
        clock.advance(10);
        String inL1 = stays.get("t");
        Out.line("two levels of one entry each; t has ten ticks to live");
        Out.line("  t stays in L1; 10 ticks later get t -> " + inL1 + "   told: "
                + heard);
        boolean expires = inL1 == null && heard.equals(List.of("EXPIRED t=T"));
        heard.clear();

        LeveledCache<String, String> moved = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), clock,
                event -> heard.add(event.toString()));
        moved.put("t", "T", 10);
        moved.put("u", "U");
        Out.line("the same, and a second put hands t down");
        Out.line("  L1 " + moved.keys(0) + " L2 " + moved.keys(1));
        clock.advance(10);
        String first = moved.get("t");
        clock.advance(1000);
        String later = moved.get("t");
        Out.line("  10 ticks later get t -> " + first + "; 1000 ticks after that "
                + "get t -> " + later + "   told: " + heard);
        boolean shown = expires && "T".equals(first) && "T".equals(later);
        Out.line(shown
                ? "VERDICT: PASS  in L1 t expired at 10 ticks; handed down, t was "
                        + "still answered 1010 ticks on"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
