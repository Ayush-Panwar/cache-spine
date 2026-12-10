package lab.u01.steps.s3;

import java.util.Random;

/** Runs step 3: the right entry leaves, and a read costs as much as the list is long. */
public final class Run {
    private static boolean linear = true;

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("capacity 2");
        System.out.println("put a=1, put b=2      keys " + cache.keys());
        System.out.println("get a -> " + cache.get("a") + "            keys "
                + cache.keys());
        cache.put("c", 3);
        System.out.println("put c=3               keys " + cache.keys());
        Integer a = cache.get("a");
        Integer b = cache.get("b");
        System.out.println("get a -> " + a);
        System.out.println("get b -> " + b);

        System.out.println();
        System.out.println("what one get costs, counted over 1,000 gets of random keys");
        cost(1_000);
        cost(10_000);
        cost(100_000);

        boolean shown = a != null && b == null && linear;
        System.out.println(shown
                ? "VERDICT: PASS  the least recently used entry left; a get "
                        + "touches every cell of the list"
                : "VERDICT: FAIL  step 3 did not behave as the page says");
    }

    private static void cost(int entries) {
        Cache<Integer, Integer> cache = new Cache<>(entries);
        for (int i = 0; i < entries; i++) cache.put(i, i);
        cache.work = 0;
        Random random = new Random(1);
        int gets = 1_000;
        for (int i = 0; i < gets; i++) cache.get(random.nextInt(entries));
        long perGet = cache.work / gets;
        System.out.printf("  %,9d entries   %,9d cells touched per get%n", entries,
                perGet);
        if (perGet != entries) linear = false;
    }
}
