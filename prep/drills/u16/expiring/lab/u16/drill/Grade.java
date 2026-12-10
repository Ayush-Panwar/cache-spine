import models.ManualClock;

/**
 * The checks of the expiring set and counter card. ExpiringCounter is the class you
 * write, in the default package:
 *
 *   new ExpiringCounter<K>(long ttl, Clock clock)
 *   long hit(K key)
 *   long hits(K key)
 *   int live()
 *
 * The clock is moved by hand, so nothing here waits and nothing depends on timing.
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
        ManualClock clock = new ManualClock();
        ExpiringCounter<String> counter = new ExpiringCounter<>(10, clock);
        check("1  nothing hit: no live key, and a count of 0",
                counter.live() == 0 && counter.hits("a") == 0,
                "live " + counter.live() + ", hits " + counter.hits("a"));
        long first = counter.hit("a");
        long second = counter.hit("a");
        counter.hit("b");
        check("2  hit returns the new count; two keys are live",
                first == 1 && second == 2 && counter.hits("a") == 2
                        && counter.live() == 2,
                "hit " + first + ", " + second + ", live " + counter.live());

        clock.advance(9);
        check("3  one tick before the deadline both still count",
                counter.live() == 2 && counter.hits("b") == 1,
                "live " + counter.live());
        clock.advance(1);
        check("4  at the deadline, with no write since: no key is live",
                counter.live() == 0, "live " + counter.live());
        check("5  an expired key counts 0, and its next hit starts at 1",
                counter.hits("a") == 0 && counter.hit("a") == 1,
                "hits " + counter.hits("a"));

        // now 10; a was hit at 10
        clock.advance(6);
        counter.hit("a");
        clock.advance(6);
        check("6  a hit starts the key's time again",
                counter.hits("a") == 2 && counter.live() == 1,
                "hits " + counter.hits("a") + ", live " + counter.live());
        clock.advance(3);
        counter.hits("a");
        clock.advance(1);
        check("7  asking for the count does not start it again",
                counter.hits("a") == 0 && counter.live() == 0,
                "hits " + counter.hits("a") + ", live " + counter.live());

        ManualClock clock2 = new ManualClock();
        ExpiringCounter<Integer> many = new ExpiringCounter<>(10, clock2);
        for (int i = 0; i < 10_000; i++) many.hit(i);
        check("8  no capacity: ten thousand keys, all live",
                many.live() == 10_000, "live " + many.live());
        clock2.advance(10);
        many.hit(-1);
        check("9  ten thousand expired and one hit since: one key is live",
                many.live() == 1, "live " + many.live());
    }
}
