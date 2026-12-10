package lab.u04.branch;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import lab.u04.steps.Schedules.Worker;
import services.Cache;
import services.CacheBuilder;
import strategies.LruPolicy;

/**
 * What one lock costs, counted, and what striping buys and costs, counted. Nothing
 * here is timed: a thread is stopped inside the cache and the others are counted
 * as waiting or finished.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("THE ONE LOCK (this stage's cache)");
        Gate gate = new Gate();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(8).policy(() -> gate.rule(new LruPolicy<>())).build();
        int waiting = Schedules.queue(gate, cache::put, cache::get, 7);

        System.out.println("THE BRANCH: 4 stripes, capacity 32 in all, 8 a stripe; "
                + "key k is in stripe k % 4");
        Gate striped = new Gate();
        StripedCache<Integer, Integer> stripes = new StripedCache<>(32, 4,
                () -> striped.rule(new LruPolicy<>()));
        for (int key = 0; key < 8; key++) stripes.put(key, key);
        striped.stop("A", "onAccess");
        Worker a = Worker.start("A", () -> stripes.get(0));
        striped.awaitStopped();
        Worker[] rest = new Worker[7];
        for (int i = 0; i < 7; i++) {
            int key = i + 1;
            rest[i] = Worker.start("T" + key, () -> stripes.get(key));
        }
        int finished = 0;
        int held = 0;
        for (Worker worker : rest) {
            if (worker.settle().equals("finished")) finished++; else held++;
        }
        System.out.println("  A is inside stripe 0, reading key 0; 7 more threads "
                + "read keys 1 to 7");
        System.out.println("  threads that finished while A was inside: " + finished
                + " of 7; waiting: " + held + " (key 4 is in A's stripe)");
        striped.release();
        a.join(5000);
        for (Worker worker : rest) worker.join(5000);

        System.out.println("what was one thing and is now four");
        StripedCache<Integer, Integer> full = new StripedCache<>(32, 4, LruPolicy::new);
        for (int i = 0; i < 9; i++) full.put(i * 4, i);
        int size = full.size();
        System.out.println("  the capacity: 9 puts, all into stripe 0, of a cache "
                + "of capacity 32");
        System.out.println("    entries held: " + size + "; evicted with "
                + (32 - size) + " places free: " + (9 - size));
        StripedCache<Integer, Integer> order = new StripedCache<>(32, 4,
                LruPolicy::new);
        order.put(1, 1);
        for (int i = 0; i < 9; i++) order.put(i * 4, i);
        boolean oldestStays = order.get(1) != null;
        boolean newerLeft = order.get(0) == null;
        System.out.println("  the order: key 1 is put first, then 9 keys of stripe "
                + "0");
        System.out.println("    the least recently used key of all, 1, is still "
                + "held: " + (oldestStays ? "yes" : "no"));
        System.out.println("    key 0, used after it, was evicted: "
                + (newerLeft ? "yes" : "no"));
        boolean right = waiting == 7 && finished == 6 && held == 1 && size == 8
                && oldestStays && newerLeft;
        System.out.println(right
                ? "VERDICT: PASS  one lock: 7 of 7 wait. 4 stripes: 6 of 7 finish; "
                        + "evicts at 8 of 32"
                : "VERDICT: FAIL  the counts are not the ones the page says");
    }
}
