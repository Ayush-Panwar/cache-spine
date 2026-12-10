package lab.u02.steps.s5;

import java.util.ArrayList;
import java.util.List;
import lab.u02.steps.Spy;
import lab.u02.steps.s3.Cache;
import models.Node;

/**
 * Step 5. Least frequently used. Three things are run: the entry used least leaves,
 * however recently it came; among equal counts the one used longest ago leaves; and
 * the lowest count, left pointing at no list by a removal, is checked before it is
 * trusted.
 */
public final class Run {
    public static void main(String[] args) {
        Spy<String, Integer> spy = new Spy<>(new LfuPolicy<>());
        Cache<String, Integer> cache = new Cache<>(3, spy);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        cache.get("a");
        cache.get("b");
        System.out.println("capacity 3: put a, put b, put c, get a, get a, get b");
        System.out.println("  counts a=3 b=2 c=1          keys " + cache.keys());
        cache.put("d", 4);
        String first = spy.removed.toString();
        System.out.println("  put d      left " + first + "         keys "
                + cache.keys());
        cache.put("e", 5);
        String second = spy.removed.toString();
        System.out.println("  put e      left " + second + "      keys "
                + cache.keys() + "   d came last and left first");

        Spy<String, Integer> tieSpy = new Spy<>(new LfuPolicy<>());
        Cache<String, Integer> tie = new Cache<>(3, tieSpy);
        tie.put("a", 1);
        tie.put("b", 2);
        tie.put("c", 3);
        tie.get("b");
        tie.get("a");
        tie.get("c");
        System.out.println("a tie: put a, put b, put c, get b, get a, get c");
        System.out.println("  counts a=2 b=2 c=2          keys " + tie.keys());
        tie.put("d", 4);
        System.out.println("  put d      left " + tieSpy.removed
                + "         b was used longest ago, though a arrived first");

        LfuPolicy<String, Integer> rule = new LfuPolicy<>();
        Node<String, Integer> a = new Node<>("a", 1);
        Node<String, Integer> b = new Node<>("b", 2);
        rule.onInsert(a);
        rule.onInsert(b);
        rule.onAccess(a);
        rule.onAccess(a);
        rule.onRemove(b);
        List<String> offered = new ArrayList<>();
        for (Node<String, Integer> node : rule.coldFirst()) offered.add(node.key);
        System.out.println("the rule alone: insert a, insert b, use a twice, remove b");
        System.out.println("  a's count is " + a.freq + ", the lowest count moved up "
                + "from 1 to 2, and no list has count 2");
        System.out.println("  coldFirst() still offers " + offered);

        boolean right = first.equals("[c]") && second.equals("[c, d]")
                && tieSpy.removed.equals(List.of("b"))
                && offered.equals(List.of("a"));
        System.out.println(right
                ? "VERDICT: PASS  the least used left " + second + "; the tie went to "
                        + tieSpy.removed + "; a wrong lowest count was caught"
                : "VERDICT: FAIL  least frequently used did not do what the page says");
    }
}
