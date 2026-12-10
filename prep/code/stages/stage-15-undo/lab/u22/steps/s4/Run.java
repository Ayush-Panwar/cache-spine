package lab.u22.steps.s4;

import java.lang.reflect.Method;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 4: step 3's session, unchanged, on this stage's cache: a write that puts a
 * value back carries that value's number. Every undo on the pile now applies.
 * Then what is still missing: there is no way forward again.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> s = new Session<>(store);
        System.out.println("step 4: the same session; a put-back keeps its number");
        s.set("x", "1");
        System.out.println("  SET x 1        x = " + store.get("x") + "      x is "
                + "at write " + store.version("x"));
        s.set("x", "2");
        System.out.println("  SET x 2        x = " + store.get("x") + "      x is "
                + "at write " + store.version("x"));
        s.delete("x");
        System.out.println("  DEL x          x = " + store.get("x") + "   x is "
                + "at write " + store.version("x") + " (absent)");
        boolean one = s.undo();
        String v1 = store.get("x");
        long n1 = store.version("x");
        System.out.println("  undo -> " + one + "   x = " + v1 + "      x is at "
                + "write " + n1);
        boolean two = s.undo();
        String v2 = store.get("x");
        long n2 = store.version("x");
        System.out.println("  undo -> " + two + "   x = " + v2 + "      x is at "
                + "write " + n2);
        boolean three = s.undo();
        String v3 = store.get("x");
        System.out.println("  undo -> " + three + "   x = " + v3);
        boolean four = s.undo();
        System.out.println("  undo -> " + four + "  the pile is empty");

        int redo = 0;
        for (Method m : Session.class.getDeclaredMethods()) {
            if (m.getName().toLowerCase().contains("redo")) redo++;
        }
        System.out.println("the client wants the 1 again. Methods of this session "
                + "with redo in the name: " + redo);
        System.out.println("  each undo called applyAll, which returned what the "
                + "undo overwrote; the session dropped it");

        boolean ok = one && two && three && !four && "2".equals(v1) && n1 == 2
                && "1".equals(v2) && n2 == 1 && v3 == null && redo == 0;
        System.out.println(ok
                ? "VERDICT: PASS  3 undos in a row applied; x went back to write "
                        + n1 + ", then write " + n2 + ", then absent"
                : "VERDICT: FAIL  step 4 did not show what the page says");
    }
}
