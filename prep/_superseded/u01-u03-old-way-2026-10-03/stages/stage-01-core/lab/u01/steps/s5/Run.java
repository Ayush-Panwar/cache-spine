package lab.u01.steps.s5;

/** Runs step 5: same script, same reads, same counts; the three `if` lines are gone. */
public class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        System.out.println("capacity 3; put A, B, C      size " + cache.size());
        System.out.println("get(A) -> " + cache.get("A") + "                   A was just used");
        cache.put("D", 4);
        System.out.println("put D                        size " + cache.size());
        String left = null;
        for (String k : new String[] {"B", "C", "A", "D"}) {
            Integer v = cache.get(k);
            System.out.println("get(" + k + ") -> " + v);
            if (v == null) left = k;
        }
        System.out.println("the key that left:       " + left);
        System.out.println();

        // The list shapes that needed a guard in step 4, on the real cache.
        Cache<String, Integer> one = new Cache<>(1);
        one.put("A", 1);                       // links into an empty list
        one.put("B", 2);                       // unlinks the only node
        System.out.println("capacity 1; put A, put B     get(A) -> " + one.get("A")
            + ", get(B) -> " + one.get("B"));
        System.out.println();

        System.out.println("entries   reads   links written   per read");
        long last = 0;
        boolean flat = true;
        for (int n : new int[] {1000, 10000, 100000}) {
            Cache<Integer, Integer> c = new Cache<>(n);
            for (int k = 0; k < n; k++) c.put(k, k);
            c.steps = 0;
            long x = 12345;
            int reads = 1000;
            for (int r = 0; r < reads; r++) {
                x = (x * 1103515245L + 12345L) % 2147483648L;
                c.get((int) (x % n));
            }
            System.out.printf("%-9d %-7d %-15d %d%n", n, reads, c.steps, c.steps / reads);
            if (last != 0 && last != c.steps / reads) flat = false;
            last = c.steps / reads;
        }
        System.out.println();
        System.out.println("VERDICT: " + ("B".equals(left) && flat ? "PASS" : "FAIL")
            + " the coldest key left (" + left + "); " + last
            + " links per read at every size, and no special case");
    }
}
