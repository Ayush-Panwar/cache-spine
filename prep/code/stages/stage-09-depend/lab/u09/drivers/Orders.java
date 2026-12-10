package lab.u09.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Function;
import strategies.Loader;

/**
 * What the order of the recompute queue costs, counted. The workload is a ladder:
 * n0, and then n1 to nd, where each one is computed from ALL the ones before it
 * (n3 = 1 + n0 + n1 + n2). The edges are declared from the last entry back to
 * the first, so a walk down from n0 meets the far end first. One put of n0, and
 * the program counts the loads it causes: on step 7's cache, whose queue is in
 * the order of the walk, and on the stage's cache, whose queue is in Kahn's
 * order. Loads are counted, never timed.
 */
public final class Orders {
    public static void main(String[] args) {
        System.out.println("one put of n0; nd is computed from every entry "
                + "before it");
        System.out.println("  entries below n0   loads, order of the walk   "
                + "loads, Kahn's order");
        boolean right = true;
        int worst = 0;
        for (int d = 1; d <= 10; d++) {
            int walk = walkOrder(d);
            int kahn = kahnOrder(d);
            System.out.println(String.format("  %16d   %25d   %19d", d, walk,
                    kahn));
            if (kahn != d || walk < kahn) right = false;
            worst = walk;
        }
        System.out.println(right
                ? "VERDICT: PASS  Kahn's order: 10 loads for 10 entries; the "
                        + "order of the walk: " + worst
                : "VERDICT: FAIL  the counts are not the ones the page "
                        + "describes");
    }

    private static int walkOrder(int d) {
        List<lab.u09.steps.s7.Cache<String, Long>> self = new ArrayList<>();
        int[] loads = {0};
        lab.u09.steps.s7.Cache<String, Long> cache =
                new lab.u09.steps.s7.CacheBuilder<String, Long>()
                .capacity(d + 2).recomputeDependents()
                .loader(sum(key -> self.get(0).get(key), loads)).build();
        self.add(cache);
        ladder(d, cache::put, cache::addDependency);
        loads[0] = 0;
        cache.put("n0", 2L);
        if (cache.peek("n" + d) != expected(d)) return -1;
        return loads[0];
    }

    private static int kahnOrder(int d) {
        List<services.Cache<String, Long>> self = new ArrayList<>();
        int[] loads = {0};
        services.Cache<String, Long> cache =
                new services.CacheBuilder<String, Long>()
                .capacity(d + 2).recomputeDependents()
                .loader(sum(key -> self.get(0).get(key), loads)).build();
        self.add(cache);
        ladder(d, cache::put, cache::addDependency);
        loads[0] = 0;
        cache.put("n0", 2L);
        if (cache.peek("n" + d) != expected(d)) return -1;
        return loads[0];
    }

    /** ni = 1 + the sum of every entry before it, each read from the cache. */
    private static Loader<String, Long> sum(Function<String, Long> get,
            int[] loads) {
        return key -> {
            loads[0]++;
            long value = 1;
            int i = Integer.parseInt(key.substring(1));
            for (int j = 0; j < i; j++) value += get.apply("n" + j);
            return value;
        };
    }

    private static void ladder(int d, BiConsumer<String, Long> put,
            BiConsumer<String, String> depend) {
        long[] value = new long[d + 1];
        value[0] = 1;
        put.accept("n0", 1L);
        for (int i = 1; i <= d; i++) {
            value[i] = 1;
            for (int j = 0; j < i; j++) value[i] += value[j];
            put.accept("n" + i, value[i]);
        }
        for (int i = d; i >= 1; i--) {
            for (int j = 0; j < i; j++) depend.accept("n" + i, "n" + j);
        }
    }

    /** What nd must be once n0 is 2. */
    private static long expected(int d) {
        long[] value = new long[d + 1];
        value[0] = 2;
        for (int i = 1; i <= d; i++) {
            value[i] = 1;
            for (int j = 0; j < i; j++) value[i] += value[j];
        }
        return value[d];
    }
}
