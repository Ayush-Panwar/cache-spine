package lab.u01.steps.s2;

/** Runs step 2: the size is held, and the wrong key pays for it. */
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
        for (String k : new String[] {"A", "B", "C", "D"}) {
            Integer v = cache.get(k);
            System.out.println("get(" + k + ") -> " + v);
            if (v == null) left = k;
        }
        boolean held = cache.size() == 3;
        System.out.println();
        System.out.println("the key that left:       " + left);
        System.out.println("the key used just before: A");
        System.out.println();
        System.out.println("VERDICT: " + (held ? "PASS" : "FAIL") + " size stayed at "
            + cache.size() + " of 3; the key that left was " + left
            + ("A".equals(left) ? ", the one read a moment before" : ""));
    }
}
