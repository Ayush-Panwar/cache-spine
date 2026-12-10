package lab.u01.drivers;

import services.Cache;

/** The three questions of step 5, asked of the finished cache. */
public class Edges {
    static int decided = 0;

    static void ask(String call, Runnable action) {
        try {
            action.run();
            System.out.printf("   %-16s -> accepted%n", call);
        } catch (RuntimeException e) {
            decided++;
            System.out.printf("   %-16s -> refused: %s (%s)%n", call,
                e.getClass().getSimpleName(), e.getMessage());
        }
    }

    public static void main(String[] args) {
        Cache<String, Integer> c = new Cache<>(3);

        System.out.println("1. a capacity of zero");
        ask("new Cache(0)", () -> new Cache<String, Integer>(0));

        System.out.println("2. a null value");
        ask("put(A, null)", () -> c.put("A", null));
        System.out.println("   size             -> " + c.size());
        System.out.println("   get(A)           -> " + c.get("A") + "   (a miss, and only a miss)");

        System.out.println("3. a null key");
        ask("put(null, 7)", () -> c.put(null, 7));
        ask("get(null)", () -> c.get(null));
        System.out.println("   size             -> " + c.size());

        System.out.println();
        System.out.println("VERDICT: " + (decided == 4 && c.size() == 0 ? "PASS" : "FAIL")
            + " " + decided + " of 4 calls refused, and the cache still holds "
            + c.size() + " entries");
    }
}
