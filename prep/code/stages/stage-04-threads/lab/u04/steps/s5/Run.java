package lab.u04.steps.s5;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import strategies.LruPolicy;

/**
 * Step 5. The sweeper: a thread of the cache's own that calls the same sweep a
 * caller could. Then the sweep against a writer on one key, forced both ways round.
 * Last, a count: this step's Cache.java is the stage's services/Cache.java.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        Cache<String, Integer> swept = new CacheBuilder<String, Integer>()
                .capacity(100).clock(clock).sweepEvery(5).build();
        int held = Schedules.unread(swept::put, clock, swept::size, 5000);
        swept.close();
        boolean stopped = false;
        for (int i = 0; i < 200 && !stopped; i++) {
            stopped = Thread.getAllStackTraces().keySet().stream()
                    .noneMatch(thread -> thread.getName().equals("cache-sweeper"));
            if (!stopped) Thread.sleep(10);
        }
        System.out.println("  after close(), a thread named cache-sweeper is still "
                + "running: " + (stopped ? "no" : "YES"));

        Gate first = new Gate();
        ManualClock clock1 = new ManualClock();
        Cache<String, Integer> one = cache(first, clock1);
        boolean sound1 = Schedules.writerThenSweeper(first, one::put, one::sweep,
                one::get, one::audit, clock1);
        Gate second = new Gate();
        ManualClock clock2 = new ManualClock();
        Cache<String, Integer> two = cache(second, clock2);
        boolean sound2 = Schedules.sweeperThenWriter(second, two::put, two::sweep,
                two::get, two::audit, clock2);

        String step = read("lab/u04/steps/s5/Cache.java")
                .replace("package lab.u04.steps.s5;", "package services;");
        boolean same = step.equals(read("services/Cache.java"));
        System.out.println("this step's Cache.java, but for its package line, is "
                + "services/Cache.java: " + (same ? "yes" : "NO"));
        System.out.println(held == 0 && stopped && sound1 && sound2 && same
                ? "VERDICT: PASS  50 of 50 swept with no call; close stops the "
                        + "thread; both orders leave k = 2"
                : "VERDICT: FAIL  the sweeper did not behave as the page says");
    }

    static Cache<String, Integer> cache(Gate gate, ManualClock clock) {
        return new CacheBuilder<String, Integer>().capacity(3).clock(clock)
                .policy(() -> gate.rule(new LruPolicy<>())).expireAfterWrite(5)
                .build();
    }

    private static String read(String file) throws Exception {
        return new String(Files.readAllBytes(Paths.get(file)), StandardCharsets.UTF_8);
    }
}
