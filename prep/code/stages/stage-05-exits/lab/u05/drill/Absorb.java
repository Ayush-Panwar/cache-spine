import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.GhostKeys;

/**
 * Grades the ten-minute rep: strategies.GhostKeys, a listener that remembers the
 * keys of evicted entries so a caller can ask whether a miss was a key the cache
 * had let go. Seven checks; it stops at the first one that does not hold.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 7;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (RuntimeException thrown) {
            System.out.println("  NOT YET  it threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    private static Cache<Integer, Integer> cache(int capacity, ManualClock clock,
            GhostKeys<Integer, Integer> ghosts) {
        return new CacheBuilder<Integer, Integer>().capacity(capacity).clock(clock)
                .listener(ghosts).build();
    }

    /** What a caller does on every read: get; on a miss, report it and store. */
    private static void read(Cache<Integer, Integer> cache,
            GhostKeys<Integer, Integer> ghosts, int key) {
        if (cache.get(key) == null) {
            ghosts.missed(key);
            cache.put(key, key);
        }
    }

    private static void run() {
        ManualClock clock = new ManualClock();
        GhostKeys<Integer, Integer> ghosts = new GhostKeys<>(4);
        Cache<Integer, Integer> cache = cache(2, clock, ghosts);
        cache.put(1, 1);
        cache.put(2, 2);
        cache.put(3, 3);
        check("1 a miss on a key that was evicted is a ghost hit",
                ghosts.missed(1) && ghosts.ghostHits() == 1,
                "1 was evicted, and missed(1) did not count it");
        check("2 a miss on a key never stored is not",
                !ghosts.missed(99) && ghosts.ghostHits() == 1,
                "missed(99) counted a key the cache never held");
        check("3 the key is forgotten once it is hit",
                !ghosts.missed(1) && ghosts.ghostHits() == 1,
                "missed(1) counted the same eviction twice");

        ghosts = new GhostKeys<>(4);
        cache = cache(2, clock, ghosts);
        cache.put(1, 1);
        cache.put(1, 10);
        cache.remove(1);
        cache.put(2, 2, 5);
        clock.advance(5);
        cache.sweep(10);
        cache.put(3, 3);
        cache.clear();
        check("4 only an eviction is remembered: not a replaced value, a remove,"
                + " an expiry or a clear",
                !ghosts.missed(1) && !ghosts.missed(2) && !ghosts.missed(3),
                "a key that left for another cause was counted as a ghost hit");

        ghosts = new GhostKeys<>(2);
        cache = cache(1, clock, ghosts);
        for (int key = 1; key <= 4; key++) cache.put(key, key);
        check("5 at most `limit` keys are remembered, the oldest forgotten first",
                !ghosts.missed(1) && ghosts.missed(2) && ghosts.missed(3),
                "with a limit of 2 and 1, 2, 3 evicted in that order, 1 should"
                        + " be forgotten and 2 and 3 remembered");

        ghosts = new GhostKeys<>(4);
        cache = cache(4, clock, ghosts);
        for (int i = 0; i < 600; i++) read(cache, ghosts, i % 6);
        long misses = cache.stats().misses;
        Cache<Integer, Integer> bigger = cache(8, clock, new GhostKeys<>(4));
        for (int i = 0; i < 600; i++) read(bigger, new GhostKeys<>(4), i % 6);
        check("6 six keys in a ring, capacity 4: " + misses + " misses, "
                + ghosts.ghostHits() + " ghost hits, SIZE; capacity 8 misses "
                + bigger.stats().misses,
                ghosts.verdict(misses).equals("SIZE")
                        && ghosts.ghostHits() == misses - 6,
                "the verdict was " + ghosts.verdict(misses) + " with "
                        + ghosts.ghostHits() + " ghost hits of " + misses
                        + " misses");

        ghosts = new GhostKeys<>(4);
        cache = cache(4, clock, ghosts);
        for (int i = 0; i < 600; i++) read(cache, ghosts, i);
        misses = cache.stats().misses;
        check("7 six hundred keys once each, capacity 4: " + misses
                + " misses, " + ghosts.ghostHits() + " ghost hits, NOT SIZE",
                ghosts.verdict(misses).equals("NOT SIZE")
                        && ghosts.ghostHits() == 0,
                "the verdict was " + ghosts.verdict(misses) + " with "
                        + ghosts.ghostHits() + " ghost hits");
    }
}
