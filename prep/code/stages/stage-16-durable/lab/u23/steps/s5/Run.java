package lab.u23.steps.s5;

import java.nio.file.Path;
import java.util.function.BiFunction;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.Clock;
import models.ManualClock;

/**
 * Step 5: the process dies in the middle of writing a record. Twice: once with the
 * tear inside the value, once with only the last digit and the line break missing.
 * First on step 4's code, then on this step's.
 */
public class Run {
    private static String[] outcome = new String[4];

    public static void main(String[] args) {
        Lab.line("with step 4's code: no checksum");
        tornTwice(0, lab.u23.steps.s4.Open::at);
        Lab.line("with this step's code: a checksum in front of every record");
        tornTwice(2, Open::at);
        Lab.done();
        boolean ok = outcome[0].startsWith("throws ")
                && outcome[1].equals("{a=1, t=short} t until 10")
                && outcome[2].equals("{a=1}") && outcome[3].equals("{a=1}");
        System.out.println(ok
                ? "VERDICT: PASS  2 tears. No checksum: 1 threw, 1 misread (10 for 105). "
                + "Checksum: both skipped"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    private static void tornTwice(int slot, BiFunction<Path, Clock, Kv> open) {
        // the tear is inside the value
        ManualClock clock = new ManualClock();
        Path dir = Lab.dir("s5a");
        Kv store = open.apply(dir, clock);
        store.set("a", "1");
        store.set("b", "2");
        Lab.tear(dir, Lab.lastRecordLength(dir) - 22);
        Lab.line("  set a, set b; the process dies inside the value of b's record");
        Lab.show(dir);
        outcome[slot] = restart(open, dir, clock, null);
        Lab.line("    the next start: " + outcome[slot]);

        // only the last digit and the line break are missing
        clock = new ManualClock();
        clock.advance(5);
        dir = Lab.dir("s5b");
        store = open.apply(dir, clock);
        store.set("a", "1");
        store.set("t", "short", 100);
        Lab.tear(dir, Lab.lastRecordLength(dir) - 2);
        Lab.line("  at tick 5: set a, set t for 100 ticks (until tick 105); the process "
                + "dies two bytes before the end of t's record");
        Lab.show(dir);
        outcome[slot + 1] = restart(open, dir, clock, "t");
        Lab.line("    the next start: " + outcome[slot + 1]);
    }

    private static String restart(BiFunction<Path, Clock, Kv> open, Path dir,
            Clock clock, String key) {
        try {
            Kv again = open.apply(dir, clock);
            Long until = key == null ? null : again.deadline(key);
            return again.contents() + (until == null ? "" : " " + key + " until " + until);
        } catch (RuntimeException thrown) {
            return "throws " + thrown.getClass().getSimpleName() + ": "
                    + thrown.getMessage();
        }
    }
}
