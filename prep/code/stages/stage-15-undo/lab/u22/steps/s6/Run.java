package lab.u22.steps.s6;

import models.ConflictException;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 6: the two piles are a class, History, and a new change empties the undone
 * one. A whole transaction is one step on the pile. Then an undo while a
 * transaction is open, which this step's session still allows.
 */
public class Run {
    public static void main(String[] args) {
        System.out.println("step 6: a new change empties the undone pile");
        Cache<String, String> books = new CacheBuilder<String, String>().build();
        Session<String, String> t = new Session<>(books);
        t.set("total", "10");
        t.set("total", "20");
        t.undo();
        t.set("note", "total-is-10");
        boolean survived = t.redo();
        String total = books.get("total");
        System.out.println("  SET total 10, SET total 20, undo, SET note "
                + "total-is-10");
        System.out.println("  redo -> " + survived + "    total = " + total
                + ", note = " + books.get("note"));

        System.out.println("a whole transaction is one step");
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> s = new Session<>(store);
        s.set("x", "3");
        s.begin();
        s.set("a", "1");
        s.set("b", "2");
        s.delete("x");
        s.commit();
        System.out.println("  SET x 3; BEGIN, SET a 1, SET b 2, DEL x, COMMIT   "
                + state(store));
        s.undo();
        String undone = state(store);
        System.out.println("  one undo                                          "
                + undone);
        s.redo();
        String redone = state(store);
        System.out.println("  one redo                                          "
                + redone);

        System.out.println("an undo while a transaction is open");
        Cache<String, String> shop = new CacheBuilder<String, String>().build();
        Session<String, String> c = new Session<>(shop);
        c.set("p", "1");
        c.begin();
        c.set("p", "2");
        boolean inside = c.undo();
        System.out.println("  SET p 1; BEGIN, SET p 2, undo -> " + inside);
        String mine = c.get("p");
        String stored = shop.get("p");
        System.out.println("  the session reads p = " + mine + "; the store holds "
                + "p = " + stored);
        String commit;
        try {
            c.commit();
            commit = "applied";
        } catch (ConflictException refused) {
            commit = refused.getMessage();
        }
        System.out.println("  COMMIT -> " + commit);
        System.out.println("  the undo took back SET p 1, from before the BEGIN, "
                + "and the transaction died of it");

        boolean ok = !survived && "10".equals(total)
                && undone.equals("a = null, b = null, x = 3")
                && redone.equals("a = 1, b = 2, x = null") && inside
                && "2".equals(mine) && stored == null
                && commit.startsWith("conflict on p");
        System.out.println(ok
                ? "VERDICT: PASS  redo after a write: false; 1 undo took "
                        + "back 3 writes; an undo broke a transaction"
                : "VERDICT: FAIL  step 6 did not show what the page says");
    }

    private static String state(Cache<String, String> store) {
        return "a = " + store.get("a") + ", b = " + store.get("b") + ", x = "
                + store.get("x");
    }
}
