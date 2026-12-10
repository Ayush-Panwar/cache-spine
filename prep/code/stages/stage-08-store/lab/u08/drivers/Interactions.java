package lab.u08.drivers;

import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import lab.u08.steps.Gate;
import repository.MapStore;
import repository.Store;
import services.Cache;
import services.CacheBuilder;

/**
 * The store behind, forced against what the cache already had: eviction, the
 * listener, a load in flight, a dependency that throws, a process that dies,
 * and no store at all. Each block prints what it forced and ends in one fact;
 * the last line is the verdict over all of them.
 */
public final class Interactions {
    private static Cache<String, String> shared;

    public static void main(String[] args) {
        boolean ok = true;

        System.out.println("1. write-behind and eviction: a dirty entry leaves");
        MapStore<String, String> store = new MapStore<>();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).store(store).writeBehind(100)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("a", "1");
        cache.put("b", "2");
        System.out.println("  put a, put b        store " + store.rows()
                + "   waiting: " + cache.audit().queued + "   dirty "
                + cache.audit().dirty);
        cache.put("c", "3");
        System.out.println("  put c evicts a      store " + store.rows()
                + "   waiting: " + cache.audit().queued + "   dirty "
                + cache.audit().dirty + "   told " + heard);
        ok &= store.rows().size() == 3 && cache.audit().queued == 0
                && heard.equals(List.of("EVICTED a=1"));

        System.out.println("2. the store refuses a write that was waiting");
        MapStore<String, String> rows = new MapStore<>();
        Store<String, String> refusesA = new Store<>() {
            public String read(String key) {
                return rows.read(key);
            }

            public void write(String key, String value) throws Exception {
                if (key.equals("a")) throw new java.io.IOException("disk full");
                rows.write(key, value);
            }

            public void delete(String key) {
                rows.delete(key);
            }
        };
        heard.clear();
        Cache<String, String> strict = new CacheBuilder<String, String>()
                .capacity(4).store(refusesA).writeBehind(100)
                .listener(event -> heard.add(event.toString())).build();
        strict.put("a", "1");
        strict.put("b", "2");
        String flush = attempt(strict::flush);
        System.out.println("  put a, put b, flush " + flush);
        strict.flush();
        System.out.println("  flush again         keys " + strict.keys()
                + "   store " + rows.rows() + "   told " + heard
                + "   storeFailures " + strict.stats().storeFailures);
        System.out.println("  get a -> " + strict.get("a") + "   the sheet: "
                + Invariants.check(strict.audit()));
        ok &= flush.contains("refused a") && strict.keys().equals(List.of("b"))
                && rows.rows().size() == 1
                && heard.equals(List.of("INVALIDATED a=1"))
                && strict.stats().storeFailures == 1;

        System.out.println("3. the store throws on a read");
        Store<String, String> unreadable = new Store<>() {
            public String read(String key) throws Exception {
                throw new java.io.IOException("connection reset");
            }

            public void write(String key, String value) {
            }

            public void delete(String key) {
            }
        };
        Cache<String, String> blind = new CacheBuilder<String, String>()
                .capacity(4).store(unreadable).build();
        blind.put("held", "1");
        String miss = attempt(() -> blind.get("other"));
        System.out.println("  put held; get other " + miss + "   keys "
                + blind.keys() + "   get held -> " + blind.get("held")
                + "   loadFailures " + blind.stats().loadFailures);
        ok &= miss.contains("load failed") && "1".equals(blind.peek("held"))
                && blind.stats().loadFailures == 1;

        System.out.println("4. invalidate, while a load of the same key is "
                + "in flight");
        MapStore<String, String> truth = new MapStore<>();
        truth.write("k", "old");
        Store<String, String> changesUnderTheRead = new Store<>() {
            public String read(String key) {
                String seen = truth.read(key);
                if ("old".equals(seen)) {
                    // another program, between the read and its return
                    truth.write(key, "new");
                    shared.invalidate(key);
                }
                return seen;
            }

            public void write(String key, String value) {
                truth.write(key, value);
            }

            public void delete(String key) {
                truth.delete(key);
            }
        };
        shared = new CacheBuilder<String, String>().capacity(4)
                .store(changesUnderTheRead).build();
        String first = shared.get("k");
        boolean kept = shared.containsKey("k");
        String second = shared.get("k");
        System.out.println("  get k -> " + first + "   the cache kept it: "
                + kept + "   get k again -> " + second);
        ok &= "old".equals(first) && !kept && "new".equals(second);

        System.out.println("5. the process dies with writes waiting");
        int lostBehind = lostByDying(true);
        int lostThrough = lostByDying(false);
        System.out.println("  5 puts, no flush, no close: write-behind lost "
                + lostBehind + " of 5; write-through lost " + lostThrough
                + " of 5");
        ok &= lostBehind == 5 && lostThrough == 0;

        System.out.println("6. no store");
        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "1");
        plain.put("b", "2");
        plain.flush();
        plain.invalidate("a");
        System.out.println("  put a, put b, flush, invalidate a   keys "
                + plain.keys() + "   waiting: " + plain.audit().queued
                + "   dirty " + plain.audit().dirty + "   get a -> "
                + plain.get("a"));
        ok &= plain.audit().queued == 0 && plain.audit().dirty.isEmpty()
                && plain.keys().equals(List.of("b"));

        System.out.println("7. a reader that arrives while a write is inside "
                + "the store");
        boolean throughWaited = readerWaits(false);
        boolean behindWaited = readerWaits(true);
        System.out.println("  write-through: get of another key, a hit, waited "
                + "for the store call: " + throughWaited);
        System.out.println("  write-behind:  the same get waited: "
                + behindWaited);
        ok &= throughWaited && !behindWaited;

        System.out.println(ok
                ? "VERDICT: PASS  7 meetings; " + lostBehind + " writes lost by "
                        + "dying; 1 reader waited under write-through"
                : "VERDICT: FAIL  a meeting did not go as the page says");
    }

    /**
     * A put of k is held inside the store; a second thread reads another key
     * the cache holds. True if that reader was parked when the store call went
     * on, false if it had already been answered.
     */
    private static boolean readerWaits(boolean behind) {
        Gate gate = new Gate("1");
        CacheBuilder<String, String> builder = new CacheBuilder<String, String>()
                .capacity(4).store(gate);
        if (behind) builder.writeBehind(100);
        Cache<String, String> cache = builder.build();
        cache.put("h", "0");
        cache.flush();
        gate.force(() -> {
            cache.put("k", "1");
            cache.flush();
        }, () -> cache.get("h"));
        return gate.parked;
    }

    private static int lostByDying(boolean behind) {
        MapStore<String, String> store = new MapStore<>();
        CacheBuilder<String, String> builder = new CacheBuilder<String, String>()
                .capacity(10).store(store);
        if (behind) builder.writeBehind(100);
        Cache<String, String> cache = builder.build();
        for (int i = 0; i < 5; i++) cache.put("k" + i, "v");
        // the process dies here: nobody calls flush or close
        return 5 - store.rows().size();
    }

    private static String attempt(Runnable action) {
        try {
            action.run();
            return "returned";
        } catch (IllegalStateException thrown) {
            return "threw: " + thrown.getMessage();
        }
    }
}
