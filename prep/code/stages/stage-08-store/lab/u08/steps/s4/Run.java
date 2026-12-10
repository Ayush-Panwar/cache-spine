package lab.u08.steps.s4;

import repository.MapStore;

/**
 * Step 4. When the queue is emptied becomes a policy: write-through empties it
 * before the put returns, write-behind when it holds a batch. The run shows the
 * batch, and then three things a queue that waits gets wrong.
 */
public final class Run {
    public static void main(String[] args) {
        MapStore<String, String> counted = new MapStore<>();
        Cache<String, String> busy = new CacheBuilder<String, String>()
                .capacity(100).store(counted).writeBehind(10).build();
        int puts = 50;
        int flushes = 0;
        for (int i = 0; i < puts; i++) {
            int before = counted.writes.get();
            busy.put("key" + i, "v");
            if (counted.writes.get() > before) flushes++;
        }
        System.out.println("write-behind, 10 at a time: " + puts + " puts, "
                + flushes + " of them waited for the store; rows written "
                + counted.writes.get());
        busy.put("last", "v");
        System.out.println("  one more put     waiting: " + busy.audit().queued
                + "   rows " + counted.rows().size());
        busy.close();
        System.out.println("  close            waiting: " + busy.audit().queued
                + "   rows " + counted.rows().size());
        boolean batched = flushes == 5 && counted.rows().size() == 51;

        System.out.println("1. an entry evicted while its write is waiting");
        MapStore<String, String> small = new MapStore<>();
        Cache<String, String> tight = new CacheBuilder<String, String>()
                .capacity(1).store(small).writeBehind(100).build();
        tight.put("a", "1");
        tight.put("b", "2");
        String a = tight.get("a");
        System.out.println("  capacity 1; put a, put b     keys " + tight.keys()
                + "   store " + small.rows() + "   waiting: "
                + tight.audit().queued);
        System.out.println("  get a -> " + a + "   a was put, never removed, "
                + "and cannot be read");

        System.out.println("2. a remove that is waiting, and a read that is not");
        MapStore<String, String> rows = new MapStore<>();
        rows.write("x", "old");
        Cache<String, String> late = new CacheBuilder<String, String>()
                .capacity(4).store(rows).writeBehind(100).build();
        late.remove("x");
        String x = late.get("x");
        System.out.println("  the store has x; remove x; get x -> " + x
                + "   the delete is still in the queue");

        System.out.println("3. a value read from the store is written back to it");
        MapStore<String, String> through = new MapStore<>();
        through.write("r", "row");
        Cache<String, String> reader = new CacheBuilder<String, String>()
                .capacity(4).store(through).build();
        int before = through.writes.get();
        reader.get("r");
        int wroteBack = through.writes.get() - before;
        System.out.println("  write-through; get r         writes to the store "
                + "made by that get: " + wroteBack);

        boolean shown = batched && a == null && "old".equals(x) && wroteBack == 1;
        System.out.println(shown
                ? "VERDICT: PASS  " + puts + " puts, " + flushes + " flushes; "
                        + "3 wrong answers: a lost, x back, " + wroteBack
                        + " write for a read"
                : "VERDICT: FAIL  the run did not show what the page says");
    }
}
