package lab.u01.steps.s4;

/**
 * Step 4's two list methods with their three `if` lines taken out, run on every
 * shape a list can have. It shows which shapes those lines were there for.
 */
public class NoGuards {
    static class Node {
        final String key;
        Node prev;
        Node next;

        Node(String key) {
            this.key = key;
        }
    }

    Node hot;
    Node cold;

    void unlink(Node n) {
        n.prev.next = n.next;
        n.next.prev = n.prev;
    }

    void linkHot(Node n) {
        n.prev = null;
        n.next = hot;
        hot.prev = n;
        hot = n;
    }

    /** A list built by hand, hottest first, without the two methods on trial. */
    static NoGuards listOf(Node... nodes) {
        NoGuards list = new NoGuards();
        for (int i = 0; i < nodes.length; i++) {
            nodes[i].prev = i == 0 ? null : nodes[i - 1];
            nodes[i].next = i == nodes.length - 1 ? null : nodes[i + 1];
        }
        if (nodes.length > 0) {
            list.hot = nodes[0];
            list.cold = nodes[nodes.length - 1];
        }
        return list;
    }

    static int threw = 0;

    static void attempt(String what, Runnable action) {
        String outcome = "fine";
        try {
            action.run();
        } catch (NullPointerException e) {
            outcome = "NullPointerException";
            threw++;
        }
        System.out.printf("%-44s %s%n", what, outcome);
    }

    public static void main(String[] args) {
        System.out.println(
            "the list, and the call                       without the guards");
        Node a = new Node("A"), b = new Node("B"), c = new Node("C");

        NoGuards empty = listOf();
        attempt("empty list:      linkHot(A)", () -> empty.linkHot(new Node("A")));

        Node only = new Node("A");
        NoGuards one = listOf(only);
        attempt("one node [A]:    unlink(A)", () -> one.unlink(only));

        NoGuards three = listOf(a, b, c);
        attempt("three [A B C]:   unlink(A), the hottest", () -> three.unlink(a));

        Node a2 = new Node("A"), b2 = new Node("B"), c2 = new Node("C");
        NoGuards three2 = listOf(a2, b2, c2);
        attempt("three [A B C]:   unlink(C), the coldest", () -> three2.unlink(c2));

        Node a3 = new Node("A"), b3 = new Node("B"), c3 = new Node("C");
        NoGuards three3 = listOf(a3, b3, c3);
        attempt("three [A B C]:   unlink(B), the middle", () -> three3.unlink(b3));

        System.out.println();
        System.out.println("VERDICT: PASS ran 5 shapes; " + threw
            + " throw without a guard; only a node with two neighbours is safe");
    }
}
