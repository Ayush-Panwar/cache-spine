package lab.u22.steps.s2;

import lab.u22.steps.s1.Cache;
import lab.u22.steps.s1.CacheBuilder;
import models.ManualClock;

/**
 * Step 2: the session keeps what its last change overwrote, and undo applies it.
 * One undo works, for a SET, a DELETE and a SET with a time to live. A second undo
 * in a row has nothing to apply.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> s = new Session<>(store);
        System.out.println("step 2: the session keeps what its last change "
                + "overwrote");
        s.set("x", "1");
        s.set("x", "2");
        System.out.println("  SET x 1, SET x 2        x = " + store.get("x"));
        boolean first = s.undo();
        String afterSet = store.get("x");
        System.out.println("  undo -> " + first + "            x = " + afterSet);
        s.delete("x");
        System.out.println("  DEL x                   x = " + store.get("x"));
        s.undo();
        String afterDelete = store.get("x");
        System.out.println("  undo -> true            x = " + afterDelete);

        System.out.println("a time to live: SET t v to live 10 at tick 0, DEL t at "
                + "tick 4, undo");
        s.set("t", "v", 10);
        clock.advance(4);
        s.delete("t");
        s.undo();
        clock.advance(5);
        String at9 = store.get("t");
        System.out.println("  at tick 9               t = " + at9);
        clock.advance(1);
        String at10 = store.get("t");
        System.out.println("  at tick 10              t = " + at10);

        System.out.println("two changes, two undos");
        s.set("x", "2");
        s.set("x", "3");
        s.undo();
        boolean second = s.undo();
        String end = store.get("x");
        System.out.println("  SET x 2, SET x 3, undo, undo -> " + second
                + "      x = " + end + "   the client wanted 1");

        boolean ok = first && "1".equals(afterSet) && "1".equals(afterDelete)
                && "v".equals(at9) && at10 == null && !second && "2".equals(end);
        System.out.println(ok
                ? "VERDICT: PASS  one undo each for a SET, a DELETE and a "
                        + "deadline; a second undo in a row: false"
                : "VERDICT: FAIL  step 2 did not show what the page says");
    }
}
