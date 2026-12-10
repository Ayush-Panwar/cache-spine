package lab.u02.steps.s3;

import lab.u02.steps.Spy;
import lab.u02.steps.s2.LruPolicy;

/**
 * Step 3. The cache can be handed its rule. Two things are run: the one-argument
 * constructor still gives the cache of unit one, and a rule handed in from outside is
 * told everything. The rule handed in here is a Spy around LruPolicy: it writes down
 * each call the cache makes, so the output is the conversation between the two.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> plain = new Cache<>(2);
        Spy<String, Integer> spy = new Spy<>(new LruPolicy<>());
        Cache<String, Integer> told = new Cache<>(2, spy);

        System.out.println("capacity 2. What the cache says to its rule, per call:");
        plain.put("a", 1);
        told.put("a", 1);
        System.out.println("  put a=1    " + spy.sinceLast());
        plain.put("b", 2);
        told.put("b", 2);
        System.out.println("  put b=2    " + spy.sinceLast());
        plain.get("a");
        told.get("a");
        System.out.println("  get a      " + spy.sinceLast());
        plain.get("z");
        told.get("z");
        System.out.println("  get z      " + spy.sinceLast() + " (a miss)");
        plain.put("a", 10);
        told.put("a", 10);
        System.out.println("  put a=10   " + spy.sinceLast() + " (an update)");
        plain.put("c", 3);
        told.put("c", 3);
        System.out.println("  put c=3    " + spy.sinceLast());
        boolean same = plain.keys().equals(told.keys());
        spy.sinceLast();
        System.out.println("new Cache(2)                  keys " + plain.keys());
        System.out.println("new Cache(2, new LruPolicy()) keys " + told.keys());
        boolean right = same && spy.removed.size() == 1
                && spy.removed.get(0).equals("b");
        System.out.println(right
                ? "VERDICT: PASS  both constructors give the same cache; the rule "
                        + "was told of " + spy.removed.size() + " removal: "
                        + spy.removed.get(0)
                : "VERDICT: FAIL  the two constructors gave different caches");
    }
}
