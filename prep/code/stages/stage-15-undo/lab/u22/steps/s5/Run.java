package lab.u22.steps.s5;

import services.Cache;
import services.CacheBuilder;

/**
 * Step 5: a change is a pair of write-sets that swap, and the session has two
 * piles. Redo works. Then a new write between an undo and a redo: the redo is
 * still applied, and the store ends in a state the client never made.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> s = new Session<>(store);
        System.out.println("step 5: a pair that swaps, and two piles");
        s.set("x", "1");
        s.set("x", "2");
        s.delete("x");
        System.out.println("  SET x 1, SET x 2, DEL x   x = " + store.get("x"));
        s.undo();
        String a = store.get("x");
        System.out.println("  undo                      x = " + a);
        s.undo();
        String b = store.get("x");
        System.out.println("  undo                      x = " + b);
        s.redo();
        String c = store.get("x");
        System.out.println("  redo                      x = " + c);
        s.redo();
        String d = store.get("x");
        System.out.println("  redo                      x = " + d);
        boolean none = s.redo();
        System.out.println("  redo -> " + none + "             nothing left to "
                + "redo");

        System.out.println("a new change between an undo and a redo");
        Cache<String, String> books = new CacheBuilder<String, String>().build();
        Session<String, String> t = new Session<>(books);
        t.set("total", "10");
        t.set("total", "20");
        t.undo();
        System.out.println("  SET total 10, SET total 20, undo     total = "
                + books.get("total"));
        t.set("note", "total-is-10");
        System.out.println("  SET note total-is-10                 note = "
                + books.get("note"));
        boolean survived = t.redo();
        String total = books.get("total");
        System.out.println("  redo -> " + survived
                + "                         total = " + total + ", note = "
                + books.get("note"));
        System.out.println("  the client never had 20 and this note together: the "
                + "redo came from a past it had left");

        boolean ok = "2".equals(a) && "1".equals(b) && "2".equals(c) && d == null
                && !none && survived && "20".equals(total);
        System.out.println(ok
                ? "VERDICT: PASS  2 undos and 2 redos applied; "
                        + "and a redo survived a new write: total = " + total
                : "VERDICT: FAIL  step 5 did not show what the page says");
    }
}
