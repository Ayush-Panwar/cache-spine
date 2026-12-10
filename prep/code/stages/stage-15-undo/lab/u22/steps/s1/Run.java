package lab.u22.steps.s1;

import java.lang.reflect.Method;
import lab.u22.steps.Show;
import models.ManualClock;
import models.Write;
import models.WriteLayer;

/**
 * Step 1: unit twenty-one's store as it stands. A client changes its mind about a
 * write, and there is nothing to call. Then what applyAll already hands back.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> s = new Session<>(store);
        System.out.println("step 1: unit twenty-one's store, nothing changed");
        s.set("x", "1");
        s.set("x", "2");
        System.out.println("  SET x 1, SET x 2                  x = " + store.get("x"));
        int named = 0;
        for (Method m : Session.class.getDeclaredMethods()) {
            String name = m.getName().toLowerCase();
            if (name.contains("undo") || name.contains("redo")) named++;
        }
        System.out.println("  the client wants the 1 back. Methods of Session with"
                + " undo or redo in the name: " + named);
        CommandLoop loop = new CommandLoop(store);
        String answer = loop.run("UNDO");
        System.out.println("  the command line, UNDO         -> " + answer);

        System.out.println("what applyAll hands back, and nobody reads");
        WriteLayer<String, String> set = new WriteLayer<>();
        set.put("x", new Write<>("3", Write.NEVER));
        WriteLayer<String, String> before = store.applyAll(set);
        System.out.println("  applyAll({x=3}) returned          " + Show.of(before));
        System.out.println("                                    x = " + store.get("x"));
        store.applyAll(before);
        String back = store.get("x");
        System.out.println("  applyAll(what it returned)        x = " + back);

        boolean ok = named == 0 && answer.equals("ERR unknown command UNDO")
                && "2".equals(back);
        System.out.println(ok
                ? "VERDICT: PASS  no undo in the session; applying "
                        + "what applyAll returned put x back to " + back
                : "VERDICT: FAIL  step 1 did not show what the page says");
    }
}
