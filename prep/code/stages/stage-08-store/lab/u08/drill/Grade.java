import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import repository.Store;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades a rebuilt stage eight through what a caller can see and nothing else:
 * the builder with store and writeBehind, put, putIfAbsent, get, peek, remove,
 * invalidate, invalidateAll, flush, keys, containsKey, stats().storeFailures and
 * what the listener is told. The store is the grader's own, so it knows every
 * call that reached it and in what order. Twelve checks; it stops at the first
 * one that does not hold and says which.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 12;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (Exception thrown) {
            System.out.println("  NOT YET  the cache threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    /** The grader's store: rows, counters, the order of the writes, two hooks. */
    static class Rows implements Store<String, String> {
        final Map<String, String> rows = new ConcurrentHashMap<>();
        final List<String> order = Collections.synchronizedList(new ArrayList<>());
        int reads;
        int writes;
        String refuses;
        Runnable duringWrite;

        public String read(String key) {
            reads++;
            return rows.get(key);
        }

        public void write(String key, String value) throws Exception {
            if (key.equals(refuses)) throw new java.io.IOException("disk full");
            if (duringWrite != null) duringWrite.run();
            writes++;
            rows.put(key, value);
            order.add(key + "=" + value);
        }

        public void delete(String key) {
            writes++;
            rows.remove(key);
            order.add("delete " + key);
        }

        Map<String, String> sorted() {
            return new TreeMap<>(rows);
        }
    }

    private static CacheBuilder<String, String> on(Store<String, String> store,
            int capacity) {
        return new CacheBuilder<String, String>().capacity(capacity).store(store);
    }

    private static void run() throws Exception {
        Rows store = new Rows();
        store.rows.put("old", "row");
        Cache<String, String> cache = on(store, 2).build();
        String first = cache.get("old");
        cache.get("old");
        check("a miss reads the store, a hit does not",
                "row".equals(first) && store.reads == 1,
                "get old gave " + first + " after " + store.reads + " reads");

        int before = store.writes;
        cache.get("old");
        cache.invalidate("old");
        cache.get("old");
        check("a value read from the store is not written back",
                store.writes == before,
                (store.writes - before) + " writes were made by gets");

        cache.put("a", "1");
        boolean there = "1".equals(store.rows.get("a"));
        cache.remove("a");
        check("write-through: the row is there when put returns; remove "
                + "deletes it", there && !store.rows.containsKey("a"),
                "the store holds " + store.sorted());

        cache.putIfAbsent("p", "9");
        check("every writer reaches the store, not only put",
                "9".equals(store.rows.get("p")),
                "after putIfAbsent p the store holds " + store.sorted());

        List<String> heard = new ArrayList<>();
        Rows truth = new Rows();
        Cache<String, String> told = on(truth, 4)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        told.put("price", "10");
        truth.rows.put("price", "12");
        told.invalidate("price");
        boolean dropped = !told.containsKey("price")
                && "12".equals(truth.rows.get("price"));
        String again = told.get("price");
        check("invalidate drops the entry from the cache only, told once",
                dropped && "12".equals(again)
                        && heard.equals(List.of("INVALIDATED price")),
                "get gave " + again + ", the store " + truth.sorted()
                        + ", the listener heard " + heard);

        told.put("x", "1");
        told.invalidateAll();
        check("invalidateAll empties the cache and leaves every row",
                told.keys().isEmpty() && truth.rows.size() == 2,
                "keys " + told.keys() + ", the store " + truth.sorted());

        Rows slow = new Rows();
        Cache<String, String> behind = on(slow, 10).writeBehind(3).build();
        behind.put("a", "1");
        behind.put("b", "2");
        boolean waited = slow.rows.isEmpty();
        behind.put("c", "3");
        boolean batch = slow.rows.size() == 3;
        behind.put("a", "10");
        behind.flush();
        check("write-behind: nothing until the batch is full, and flush "
                + "empties the queue", waited && batch
                && "10".equals(slow.rows.get("a")),
                "after two puts the store was empty: " + waited
                        + "; it ends as " + slow.sorted());

        Rows small = new Rows();
        Cache<String, String> tight = on(small, 1).writeBehind(100).build();
        tight.put("a", "1");
        tight.put("b", "2");
        String evicted = tight.get("a");
        check("an entry evicted while its write is waiting is not lost",
                "1".equals(evicted), "get a gave " + evicted);

        Rows late = new Rows();
        late.rows.put("x", "old");
        Cache<String, String> remover = on(late, 4).writeBehind(100).build();
        remover.remove("x");
        String removed = remover.get("x");
        check("a remove that is waiting is seen by the next read",
                removed == null, "get x gave " + removed + " after remove x");

        Rows full = new Rows();
        full.refuses = "a";
        heard.clear();
        Cache<String, String> strict = on(full, 4)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        boolean threw = false;
        try {
            strict.put("a", "1");
        } catch (IllegalStateException refused) {
            threw = true;
        }
        strict.put("b", "2");
        check("a write the store refuses: the put throws, the entry leaves, "
                + "the next write gets through",
                threw && !strict.containsKey("a")
                        && heard.equals(List.of("INVALIDATED a"))
                        && strict.stats().storeFailures == 1
                        && "2".equals(full.rows.get("b")),
                "threw " + threw + ", keys " + strict.keys() + ", heard " + heard
                        + ", storeFailures " + strict.stats().storeFailures
                        + ", the store " + full.sorted());

        // two writers of one key, forced: the first is inside the store with
        // k=1 when the second starts; it goes on only when the second has ended
        // or is parked. The lock check rides on the same run: while the first
        // is inside the store, a third thread asks the cache for its counters,
        // which takes the cache's lock and nothing else.
        Rows gate = new Rows();
        CountDownLatch entered = new CountDownLatch(1);
        Thread[] second = new Thread[1];
        boolean[] answered = new boolean[1];
        List<Cache<String, String>> sharedBox = new ArrayList<>();
        gate.duringWrite = () -> {
            if (entered.getCount() == 0) return;
            entered.countDown();
            Thread asker = new Thread(() -> sharedBox.get(0).stats());
            asker.start();
            try {
                asker.join(2000);
                answered[0] = !asker.isAlive();
                while (!canDoNoMore(second[0])) Thread.sleep(1);
            } catch (InterruptedException stop) {
                Thread.currentThread().interrupt();
            }
        };
        sharedBox.add(on(gate, 2).build());
        Thread one = new Thread(() -> sharedBox.get(0).put("k", "1"));
        Thread two = new Thread(() -> sharedBox.get(0).put("k", "2"));
        one.start();
        entered.await();
        second[0] = two;
        two.start();
        one.join();
        two.join();
        check("the cache's lock is free while the store is being called",
                answered[0], "a reader was not answered while a write was "
                        + "inside the store");
        check("two writers: the store ends with the value the cache holds",
                "2".equals(sharedBox.get(0).peek("k")) && "2".equals(gate.rows.get("k")),
                "the cache holds k=" + sharedBox.get(0).peek("k") + ", the store k="
                        + gate.rows.get("k") + ", written in the order "
                        + gate.order);
    }

    private static boolean canDoNoMore(Thread thread)
            throws InterruptedException {
        if (thread == null) return false;
        for (int look = 0; look < 3; look++) {
            Thread.State state = thread.getState();
            if (state == Thread.State.TERMINATED) return true;
            if (state != Thread.State.WAITING
                    && state != Thread.State.BLOCKED) return false;
            Thread.sleep(20);
        }
        return true;
    }
}
