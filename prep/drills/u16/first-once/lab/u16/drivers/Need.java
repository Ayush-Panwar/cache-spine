package lab.u16.drivers;

import java.util.Iterator;
import models.Node;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.FifoPolicy;
import strategies.PolicyWrapper;

/**
 * "Who is first?", asked of a cache of 100,000 once-only users, two ways: through
 * keys(), which the final cache already has, and through eldest(), which this card
 * adds. A rule around the rule counts the nodes the cache walks. run-all.sh writes
 * what this prints to lab/u16/runs/need.txt.
 */
public class Need {
    static long walked;

    /** The rule inside, with every step of its cold-first walk counted. */
    static final class Counting<K, V> extends PolicyWrapper<K, V> {
        Counting(EvictionPolicy<K, V> inner) {
            super(inner);
        }

        public Iterable<Node<K, V>> coldFirst() {
            Iterable<Node<K, V>> real = inner.coldFirst();
            return () -> new Iterator<>() {
                private final Iterator<Node<K, V>> it = real.iterator();

                public boolean hasNext() {
                    return it.hasNext();
                }

                public Node<K, V> next() {
                    walked++;
                    return it.next();
                }
            };
        }
    }

    public static void main(String[] args) {
        int users = 100_000;
        Cache<String, Boolean> once = new CacheBuilder<String, Boolean>()
                .policy(() -> new Counting<>(new FifoPolicy<>())).build();
        for (int i = 0; i < users; i++) once.put("u" + i, Boolean.TRUE);

        walked = 0;
        String viaKeys = once.keys().get(0);
        long forKeys = walked;
        System.out.println("keys().get(0)  answers " + viaKeys + "; nodes walked: "
                + forKeys);

        walked = 0;
        String viaEldest = once.eldest();
        long forEldest = walked;
        System.out.println("eldest()       answers " + viaEldest
                + "; nodes walked: " + forEldest);

        once.remove("u0");
        walked = 0;
        String next = once.eldest();
        System.out.println("u0 comes back and leaves the list; eldest() answers "
                + next + "; nodes walked: " + walked);

        boolean ok = viaKeys.equals("u0") && viaEldest.equals("u0")
                && forKeys == users && forEldest == 1 && next.equals("u1")
                && walked == 1;
        System.out.println(ok
                ? "VERDICT: PASS  the same answer; keys() walked " + forKeys
                        + " nodes for it, eldest() walked " + forEldest
                : "VERDICT: FAIL  the two ways did not behave as the page says");
    }
}
