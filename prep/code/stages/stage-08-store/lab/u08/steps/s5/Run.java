package lab.u08.steps.s5;

import java.util.List;
import lab.oracle.Invariants;
import repository.MapStore;

/**
 * Step 5. An entry knows it is not in the store yet (dirty). A dirty entry
 * leaving forces the flush, and a read of the store empties the queue first.
 * The three wrong answers of step 4 are run again. Then the next need: the row
 * changes in the store, behind the cache's back.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("1. an entry evicted while its write is waiting");
        MapStore<String, String> small = new MapStore<>();
        Cache<String, String> tight = new CacheBuilder<String, String>()
                .capacity(1).store(small).writeBehind(100).build();
        tight.put("a", "1");
        System.out.println("  capacity 1; put a            dirty "
                + tight.audit().dirty + "   waiting: " + tight.audit().queued
                + "   store " + small.rows());
        tight.put("b", "2");
        System.out.println("  put b evicts a               dirty "
                + tight.audit().dirty + "   waiting: " + tight.audit().queued
                + "   store " + small.rows());
        String a = tight.get("a");
        System.out.println("  get a -> " + a);

        System.out.println("2. a remove that is waiting, and a read");
        MapStore<String, String> rows = new MapStore<>();
        rows.write("x", "old");
        Cache<String, String> late = new CacheBuilder<String, String>()
                .capacity(4).store(rows).writeBehind(100).build();
        late.remove("x");
        String x = late.get("x");
        System.out.println("  the store has x; remove x; get x -> " + x
                + "   the read emptied the queue first");

        System.out.println("3. a value read from the store");
        MapStore<String, String> through = new MapStore<>();
        through.write("r", "row");
        Cache<String, String> reader = new CacheBuilder<String, String>()
                .capacity(4).store(through).build();
        int before = through.writes.get();
        reader.get("r");
        int wroteBack = through.writes.get() - before;
        System.out.println("  write-through; get r         writes to the store "
                + "made by that get: " + wroteBack);

        Cache<String, String> waiting = new CacheBuilder<String, String>()
                .capacity(4).store(new MapStore<>()).writeBehind(100).build();
        waiting.put("a", "1");
        waiting.put("b", "2");
        List<String> sheet = Invariants.check(waiting.audit());
        System.out.println("the sheet, with two writes waiting: " + sheet);

        System.out.println("the next need: another program changes the row");
        MapStore<String, String> truth = new MapStore<>();
        Cache<String, String> stale = new CacheBuilder<String, String>()
                .capacity(4).store(truth).build();
        stale.put("price", "10");
        truth.write("price", "12");
        String served = stale.get("price");
        System.out.println("  put price=10; the store is set to 12 directly; "
                + "get price -> " + served);
        stale.remove("price");
        System.out.println("  remove price                 store " + truth.rows()
                + "   the only way to drop it deletes the row");

        boolean shown = "1".equals(a) && x == null && wroteBack == 0
                && sheet.isEmpty() && "10".equals(served)
                && truth.rows().isEmpty();
        System.out.println(shown
                ? "VERDICT: PASS  a read back as " + a + ", x gone, "
                        + wroteBack + " writes for a read; a stale price "
                        + served + " remains"
                : "VERDICT: FAIL  the run did not show what the page says");
    }
}
