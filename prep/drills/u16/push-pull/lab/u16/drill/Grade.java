/**
 * The checks of the push / pull card. PushPull is the class you write, in the
 * default package:
 *
 *   new PushPull(int capacity)
 *   void push(long id, String data)
 *   String pull(long id)
 *   int size()
 */
public class Grade {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    public static void main(String[] args) {
        try {
            run();
        } catch (RuntimeException e) {
            failed++;
            System.out.println("FAIL  a check threw " + e);
        }
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " of " + passed + " checks"
                : "VERDICT: FAIL  " + failed + " of " + (passed + failed)
                        + " checks failed");
    }

    private static void run() {
        PushPull buffer = new PushPull(3);
        buffer.push(10, "a");
        buffer.push(20, "b");
        buffer.push(30, "c");
        check("1  a pushed id is pulled back", "b".equals(buffer.pull(20)),
                "" + buffer.pull(20));
        check("2  an id never pushed is null", buffer.pull(15) == null,
                "" + buffer.pull(15));

        buffer.pull(10);
        buffer.pull(10);
        buffer.push(40, "d");
        check("3  full: the smallest id leaves, however often it was pulled",
                buffer.pull(10) == null && "b".equals(buffer.pull(20)),
                "10 -> " + buffer.pull(10) + ", 20 -> " + buffer.pull(20));
        check("4  never more than the capacity", buffer.size() == 3,
                "size " + buffer.size());
        check("5  a pull takes nothing out", "d".equals(buffer.pull(40))
                && "d".equals(buffer.pull(40)) && buffer.size() == 3,
                "size " + buffer.size());

        boolean refused = false;
        try {
            buffer.push(40, "again");
        } catch (IllegalArgumentException e) {
            refused = true;
        }
        check("6  an id that does not go up is refused, and nothing changes",
                refused && "d".equals(buffer.pull(40)) && buffer.size() == 3,
                "refused " + refused + ", 40 -> " + buffer.pull(40));
        boolean refusedLower = false;
        try {
            buffer.push(5, "low");
        } catch (IllegalArgumentException e) {
            refusedLower = true;
        }
        buffer.push(41, "e");
        check("7  after a refusal the next id still goes in",
                refusedLower && "e".equals(buffer.pull(41))
                        && buffer.pull(5) == null,
                "refused " + refusedLower + ", 41 -> " + buffer.pull(41));

        PushPull big = new PushPull(100);
        for (long id = 1; id <= 1000; id++) {
            big.push(id, "m" + id);
            if (id % 7 == 0) big.pull(id - 50);
        }
        boolean window = big.size() == 100;
        for (long id = 1; id <= 1000; id++) {
            boolean kept = big.pull(id) != null;
            if (kept != (id > 900)) window = false;
        }
        check("8  after a thousand pushes exactly the newest hundred are kept",
                window, "size " + big.size());

        PushPull one = new PushPull(1);
        one.push(1, "x");
        one.push(2, "y");
        check("9  a capacity of one keeps the newest", one.pull(1) == null
                && "y".equals(one.pull(2)), "1 -> " + one.pull(1));
    }
}
