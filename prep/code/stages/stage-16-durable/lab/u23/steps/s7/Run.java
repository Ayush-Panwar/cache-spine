package lab.u23.steps.s7;

import java.nio.file.Path;
import java.util.function.BiFunction;
import lab.u23.steps.Kv;
import lab.u23.steps.Lab;
import models.Clock;
import models.ManualClock;

/**
 * Step 7: the process dies while a COMMIT of three changes is being logged. First on
 * step 6's code, where each change is a record of its own; then on this step's, where
 * the commit is one record.
 */
public class Run {
    private static String[] outcome = new String[2];
    private static int[] records = new int[2];

    public static void main(String[] args) {
        Lab.line("with step 6's code: one record per change");
        commitAndDie(0, lab.u23.steps.s6.Open::at);
        Lab.line("with this step's code: one record per commit");
        commitAndDie(1, Open::at);
        Lab.done();
        boolean ok = records[0] == 3 && outcome[0].equals("{a=10}")
                && records[1] == 1 && outcome[1].equals("{a=1, b=2}");
        System.out.println(ok
                ? "VERDICT: PASS  a commit as 3 records came back as 2 changes; as 1 "
                + "record, as none"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    private static void commitAndDie(int slot, BiFunction<Path, Clock, Kv> open) {
        ManualClock clock = new ManualClock();
        Path dir = Lab.dir("s7");
        Kv store = open.apply(dir, clock);
        store.set("a", "1");
        store.set("b", "2");
        int before = Lab.records(dir).size();
        store.begin();
        store.set("a", "10");
        store.delete("b");
        store.set("c", "3");
        int waiting = Lab.records(dir).size() - before;
        store.commit();
        records[slot] = Lab.records(dir).size() - before;
        Lab.line("  set a 1, set b 2; then BEGIN, set a 10, delete b, set c 3: "
                + waiting + " records so far for the transaction; COMMIT: "
                + records[slot]);
        Lab.show(dir);
        Lab.line("  live: " + store.contents());
        if (records[slot] > 1) {
            Lab.dropLastRecord(dir);
            Lab.line("  the process dies before the last of those records reaches "
                    + "the file");
        } else {
            Lab.tear(dir, Lab.lastRecordLength(dir) * 2 / 3);
            Lab.line("  the process dies two thirds of the way into that record");
        }
        outcome[slot] = open.apply(dir, clock).contents();
        Lab.line("  the next start rebuilds " + outcome[slot]);
    }
}
