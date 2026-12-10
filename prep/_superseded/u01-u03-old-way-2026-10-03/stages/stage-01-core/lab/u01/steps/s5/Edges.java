package lab.u01.steps.s5;

/** Three questions step 5 never decided. Each is asked, and the answer printed. */
public class Edges {
    public static void main(String[] args) {
        int undecided = 0;

        System.out.println("1. a capacity of zero");
        try {
            Cache<String, Integer> zero = new Cache<>(0);
            System.out.println("   new Cache(0)   -> accepted");
            zero.put("A", 1);
            System.out.println("   put(A, 1)      -> stored; size " + zero.size());
        } catch (RuntimeException e) {
            System.out.println("   put(A, 1)      -> " + e.getClass().getSimpleName()
                + ", thrown from inside the list code");
        }
        undecided++;

        System.out.println("2. a null value");
        Cache<String, Integer> c = new Cache<>(3);
        c.put("A", null);
        System.out.println("   put(A, null)   -> accepted; size " + c.size());
        System.out.println("   get(A)         -> " + c.get("A") + "   (held)");
        System.out.println("   get(Z)         -> " + c.get("Z") + "   (never put)");
        if (c.get("A") == c.get("Z")) undecided++;

        System.out.println("3. a null key");
        Cache<String, Integer> d = new Cache<>(3);
        d.put(null, 7);
        System.out.println("   put(null, 7)   -> accepted; size " + d.size());
        System.out.println("   get(null)      -> " + d.get(null));
        if (d.size() == 1) undecided++;

        System.out.println();
        System.out.println("VERDICT: PASS asked 3 questions; " + undecided
            + " have an answer nobody chose");
    }
}
