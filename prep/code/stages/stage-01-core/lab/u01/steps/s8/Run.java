package lab.u01.steps.s8;

import java.util.Random;
import java.util.function.IntSupplier;

/**
 * Runs step 8: step 7 and step 8 give the same answers, and differ in how many
 * entries the cache holds in the middle of a put.
 */
public final class Run {
    /** A key that asks the cache its size every time the map hashes it. */
    static final class Probe {
        static IntSupplier size = () -> 0;
        static int most;
        final int id;

        Probe(int id) {
            this.id = id;
        }

        @Override
        public int hashCode() {
            most = Math.max(most, size.getAsInt());
            return id;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Probe && ((Probe) other).id == id;
        }

        @Override
        public String toString() {
            return "k" + id;
        }
    }

    public static void main(String[] args) {
        int capacity = 2;
        int ops = 10_000;
        lab.u01.steps.s7.Cache<Probe, Integer> before =
                new lab.u01.steps.s7.Cache<>(capacity);
        Cache<Probe, Integer> after = new Cache<>(capacity);

        Random random = new Random(1);
        int same = 0;
        int mostBefore = 0;
        int mostAfter = 0;
        for (int i = 0; i < ops; i++) {
            Probe key = new Probe(random.nextInt(6));
            boolean read = random.nextBoolean();
            int value = random.nextInt(1000);

            Probe.most = 0;
            Probe.size = before::size;
            Integer gotBefore = read ? before.get(key) : null;
            if (!read) before.put(key, value);
            mostBefore = Math.max(mostBefore, Probe.most);

            Probe.most = 0;
            Probe.size = after::size;
            Integer gotAfter = read ? after.get(key) : null;
            if (!read) after.put(key, value);
            mostAfter = Math.max(mostAfter, Probe.most);

            Probe.size = () -> 0;
            boolean agree = java.util.Objects.equals(gotBefore, gotAfter)
                    && before.keys().toString().equals(after.keys().toString());
            if (agree) same++;
        }
        System.out.printf("capacity %d, %,d random gets and puts on both%n", capacity,
                ops);
        System.out.printf("the same answer and the same keys after %,d of %,d%n", same,
                ops);
        System.out.println("the most entries held at any moment inside a put");
        System.out.println("  step 7 (insert, then evict)    " + mostBefore);
        System.out.println("  step 8 (evict, then insert)    " + mostAfter);

        boolean shown = same == ops && mostBefore == capacity + 1
                && mostAfter == capacity;
        System.out.println(shown
                ? "VERDICT: PASS  the same answers; inside a put step 7 goes one "
                        + "over its capacity, step 8 never"
                : "VERDICT: FAIL  step 8 did not behave as the page says");
    }
}
