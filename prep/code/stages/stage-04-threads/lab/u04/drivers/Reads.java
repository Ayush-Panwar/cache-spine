package lab.u04.drivers;

import java.util.Random;
import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import models.Node;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;
import strategies.LruPolicy;
import strategies.Policies;

/**
 * What does a read WRITE? For each rule, 1,000 gets on a full cache, with the
 * node looked at just before and just after the rule hears of the read. Then a
 * read that removes. Then two reads at once on this stage's cache.
 */
public final class Reads {
    private static final class Seen<K, V> implements EvictionPolicy<K, V> {
        private final EvictionPolicy<K, V> inner;
        int links;
        int counts;
        int bits;

        Seen(EvictionPolicy<K, V> inner) {
            this.inner = inner;
        }

        public void onInsert(Node<K, V> node) {
            inner.onInsert(node);
        }

        public void onAccess(Node<K, V> node) {
            Node<K, V> prev = node.prev;
            Node<K, V> next = node.next;
            int freq = node.freq;
            inner.onAccess(node);
            if (node.prev != prev || node.next != next) links++;
            if (node.freq != freq) counts++;
            if (node.referenced) bits++;
        }

        public void onRemove(Node<K, V> node) {
            inner.onRemove(node);
        }

        public Iterable<Node<K, V>> coldFirst() {
            return inner.coldFirst();
        }
    }

    public static void main(String[] args) throws Exception {
        System.out.println("what 1,000 reads write "
                + "(capacity 8, all 8 keys held, the same reads for each rule)");
        int lruLinks = 0;
        int clockLinks = -1;
        for (String rule : new String[] {"LRU", "LFU", "FIFO", "CLOCK"}) {
            Seen<Integer, Integer> seen = new Seen<>(Policies.byName(rule));
            Cache<Integer, Integer> cache = new Cache<>(8, seen);
            for (int key = 0; key < 8; key++) cache.put(key, key);
            Random random = new Random(7);
            for (int i = 0; i < 1000; i++) cache.get(random.nextInt(8));
            System.out.println("  " + String.format("%-5s", rule)
                    + " of 1,000 reads: links rewritten " + seen.links
                    + "; count raised " + seen.counts
                    + "; bit left set " + seen.bits);
            if (rule.equals("LRU")) lruLinks = seen.links;
            if (rule.equals("CLOCK")) clockLinks = seen.links;
        }

        System.out.println("a read of an expired entry, under CLOCK "
                + "(8 entries that live 5 ticks; the clock moves 6)");
        ManualClock clock = new ManualClock();
        Cache<Integer, Integer> timed = new CacheBuilder<Integer, Integer>()
                .capacity(8).policy("CLOCK").clock(clock).expireAfterWrite(5).build();
        for (int key = 0; key < 8; key++) timed.put(key, key);
        clock.advance(6);
        int before = timed.size();
        for (int key = 0; key < 8; key++) timed.get(key);
        int removed = before - timed.size();
        System.out.println("  entries held before 8 gets: " + before + "; after: "
                + timed.size() + "; so gets that took an entry out of the map: "
                + removed);

        Gate gate = new Gate();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3).policy(() -> gate.rule(new LruPolicy<>())).build();
        int most = Schedules.twoReaders(gate, cache::put, cache::get);
        System.out.println(lruLinks > 0 && clockLinks == 0 && removed == 8 && most == 1
                ? "VERDICT: PASS  an LRU read rewrites links (" + lruLinks
                        + " of 1000); a CLOCK read sets a bit"
                : "VERDICT: FAIL  the reads did not do what the page says");
    }
}
