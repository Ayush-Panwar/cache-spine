//@file 15
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/** Undo and redo: every change is a write-set that returns what it overwrote. */
public class UndoMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> s = new Session<>(store);

        System.out.println("undo and redo of a SET and a DELETE");
        s.set("x", "1");
        s.set("x", "2");
        s.delete("x");
        System.out.println("  set 1, set 2, delete: x = " + store.get("x"));
        s.undo();
        System.out.println("  undo:                 x = " + store.get("x"));
        s.undo();
        System.out.println("  undo:                 x = " + store.get("x"));
        s.redo();
        System.out.println("  redo:                 x = " + store.get("x"));

        System.out.println("a new write empties redo");
        s.undo();
        s.set("x", "3");
        System.out.println("  undo, set 3, redo -> " + s.redo() + "   x = "
                + store.get("x"));

        System.out.println("a whole transaction is one step");
        s.begin();
        s.set("a", "1");
        s.set("b", "2");
        s.delete("x");
        s.commit();
        System.out.println("  committed:  a = " + store.get("a") + ", b = "
                + store.get("b") + ", x = " + store.get("x"));
        s.undo();
        System.out.println("  one undo:   a = " + store.get("a") + ", b = "
                + store.get("b") + ", x = " + store.get("x"));
        s.redo();
        System.out.println("  one redo:   a = " + store.get("a") + ", b = "
                + store.get("b") + ", x = " + store.get("x"));

        System.out.println("undo brings a deadline back as it was, not a fresh "
                + "one");
        s.set("t", "v", 10);
        clock.advance(4);
        s.delete("t");
        s.undo();
        clock.advance(5);
        System.out.println("  set for 10 at tick 0, deleted at 4, undone: at tick "
                + "9 t = " + store.get("t"));
        clock.advance(1);
        System.out.println("  at tick 10 t = " + store.get("t"));

        System.out.println("undoing the delete of an entry whose deadline has "
                + "since passed");
        s.set("u", "v", 5);
        s.delete("u");
        clock.advance(5);
        System.out.println("  undo -> " + s.undo() + ", u = " + store.get("u")
                + "   it would have expired by now, so it stays gone");

        System.out.println("inside a transaction undo is refused: ROLLBACK is the "
                + "way back");
        s.begin();
        try {
            s.undo();
        } catch (IllegalStateException refused) {
            System.out.println("  " + refused.getMessage());
        }
        s.rollback();

        System.out.println("someone else changed the key since: the undo is "
                + "refused and stays on the pile");
        Session<String, String> other = new Session<>(store);
        s.set("shared", "mine");
        other.set("shared", "theirs");
        try {
            s.undo();
        } catch (ConflictException refused) {
            System.out.println("  " + refused.getMessage());
        }
        System.out.println("  shared = " + store.get("shared"));

        System.out.println("on a cache with a capacity: undo of a change to an "
                + "entry the cache has since evicted");
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(1)
                .build();
        Session<String, String> t = new Session<>(small);
        t.set("k", "1");
        t.set("k", "2");
        small.put("other", "x");
        try {
            t.undo();
        } catch (ConflictException refused) {
            System.out.println("  " + refused.getMessage());
        }
    }
}
