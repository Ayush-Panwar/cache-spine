package lab.u01.steps.s1;

/** Runs step 1: it answers, and it never lets go of anything. */
public class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>();
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        System.out.println("put A, B, C");
        System.out.println("get(A) -> " + cache.get("A"));
        System.out.println("get(Z) -> " + cache.get("Z"));
        System.out.println("size   -> " + cache.size());
        System.out.println();

        Cache<Integer, Integer> big = new Cache<>();
        int put = 0;
        System.out.println("keys put   keys held");
        for (int target : new int[] {10, 1000, 100000}) {
            while (put < target) {
                big.put(put, put);
                put++;
            }
            System.out.printf("%-10d %d%n", put, big.size());
        }
        boolean all = big.size() == put;
        System.out.println();
        System.out.println("VERDICT: " + (all ? "PASS" : "FAIL") + " the map holds "
            + big.size() + " of the " + put + " keys it was given; nothing ever leaves");
    }
}
