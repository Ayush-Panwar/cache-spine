package lab.u23.steps.s6;

import java.nio.file.Path;
import java.util.function.BiFunction;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.Clock;
import models.ManualClock;

/**
 * Step 6: after a torn record, the store goes on taking writes. First on step 5's
 * code, which skips the torn half and leaves it in the file; then on this step's,
 * which cuts it off.
 */
public class Run {
    private static String[] outcome = new String[2];

    public static void main(String[] args) {
        Lab.line("with step 5's code: the torn half is skipped, and left in the file");
        outcome[0] = goOn(lab.u23.steps.s5.Open::at);
        Lab.line("with this step's code: the torn half is cut off the file");
        outcome[1] = goOn(Open::at);
        Lab.done();
        System.out.println(outcome[0].equals("{a=1}") && outcome[1].equals("{a=1, f=6}")
                ? "VERDICT: PASS  the write after a tear: lost with the half left in, "
                + "kept with it cut off"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    private static String goOn(BiFunction<Path, Clock, Kv> open) {
        ManualClock clock = new ManualClock();
        Path dir = Lab.dir("s6");
        Kv store = open.apply(dir, clock);
        store.set("a", "1");
        store.set("e", "5");
        Lab.tear(dir, Lab.lastRecordLength(dir) / 2);
        Lab.line("  set a, set e; the process dies half way into e's record");
        Kv second = open.apply(dir, clock);
        Lab.line("  the next start rebuilds " + second.contents() + ", and the log is "
                + "now:");
        Lab.show(dir);
        second.set("f", "6");
        Lab.line("  set f returns normally, and the log is now:");
        Lab.show(dir);
        Lab.line("  live: " + second.contents());
        Kv third = open.apply(dir, clock);
        Lab.line("  the start after that rebuilds " + third.contents());
        return third.contents();
    }
}
