package lab.u03.steps.s4;

import strategies.FifoPolicy;

/**
 * What does FIFO's remove cost? The key counts how often it is compared with
 * another key, so the search inside the collection can be seen from outside.
 */
public class Fifo {
    static long compared = 0;

    static final class Key {
        final int id;

        Key(int id) {
            this.id = id;
        }

        @Override
        public boolean equals(Object other) {
            compared++;
            return other instanceof Key && ((Key) other).id == id;
        }

        @Override
        public int hashCode() {
            return id;
        }
    }

    public static void main(String[] args) {
        boolean walked = true;
        boolean none = true;
        for (int size : new int[] {10, 1000, 100000}) {
            FifoPolicy<Key> fifo = new FifoPolicy<>();
            Key last = null;
            for (int i = 0; i < size; i++) {
                last = new Key(i);
                fifo.onInsert(last);
            }
            compared = 0;
            fifo.remove(last);
            walked &= compared == size;
            none &= compared == 0;
            System.out.printf("%6d keys held; remove the newest: %6d keys compared%n",
                size, compared);
        }
        if (args[0].equals("walk")) {
            System.out.println("VERDICT: " + (walked
                ? "PASS a removal compared every key held, at every size"
                : "FAIL a removal did not walk the whole queue"));
        } else {
            System.out.println("VERDICT: " + (none
                ? "PASS a removal compared no keys, at every size"
                : "FAIL a removal compared keys"));
        }
    }
}
