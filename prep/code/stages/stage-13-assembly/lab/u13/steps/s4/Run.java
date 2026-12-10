package lab.u13.steps.s4;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import services.Cache;
import services.CacheBuilder;
import services.CacheManager;

/**
 * Step 4: the same forced schedule as step 3, on CacheManager. Then the two things a
 * program does with a set of named caches: list them, and close them all.
 */
public class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("get-or-create in one step: two callers arrive together");
        CacheManager manager = new CacheManager();
        AtomicInteger configured = new AtomicInteger();
        Object[] got = new Object[1];
        String[] secondState = new String[1];
        Thread second = new Thread(() -> {
            Cache<String, String> mine = manager.cache("users", () -> {
                configured.incrementAndGet();
                return new CacheBuilder<String, String>().capacity(2);
            });
            mine.put("u1", "ann");
            got[0] = mine;
        }, "second");
        Cache<String, String> first = manager.cache("users", () -> {
            configured.incrementAndGet();
            second.start();
            while (second.getState() != Thread.State.TERMINATED
                    && second.getState() != Thread.State.BLOCKED) {
                Thread.onSpinWait();
            }
            secondState[0] = second.getState().toString();
            return new CacheBuilder<String, String>().capacity(2);
        });
        second.join();
        Cache<String, String> later = manager.cache("users",
                () -> new CacheBuilder<String, String>().capacity(99));
        System.out.println("  while the first caller was configuring, the second "
                + "caller: " + secondState[0]);
        System.out.println("  configurations run: " + configured.get()
                + "   caches built for one name: " + (first == got[0] ? 1 : 2));
        System.out.println("  the second caller put u1; a later request for users "
                + "reads u1 -> " + later.get("u1"));
        System.out.println("  the later request asked for capacity 99 and got "
                + "capacity " + later.audit().capacity
                + ": the first configuration wins");

        System.out.println("a refused configuration registers nothing");
        String said;
        try {
            manager.cache("broken", () -> new CacheBuilder<String, String>()
                    .pinning());
            said = "built";
        } catch (IllegalStateException refused) {
            said = "refused";
        }
        System.out.println("  broken: " + said + "; names " + manager.names());

        System.out.println("three caches that each run a sweeper thread");
        manager.cache("sessions", () -> new CacheBuilder<String, String>()
                .capacity(5).expireAfterWrite(1000).sweepEvery(1000));
        manager.cache("prices", () -> new CacheBuilder<String, Integer>()
                .capacity(5).expireAfterWrite(1000).sweepEvery(1000));
        manager.cache("pages", () -> new CacheBuilder<Integer, String>()
                .capacity(5).expireAfterWrite(1000).sweepEvery(1000));
        List<Thread> running = sweepers();
        int before = running.size();
        System.out.println("  names " + manager.names() + "   sweepers running: "
                + before);
        manager.close();
        // an interrupted sweeper ends on its own; wait for each, then count again
        for (Thread thread : running) thread.join(5000);
        int after = sweepers().size();
        System.out.println("  after close()                               "
                + "sweepers running: " + after);

        boolean ok = first == got[0] && configured.get() == 1
                && "BLOCKED".equals(secondState[0]) && "ann".equals(later.get("u1"))
                && later.audit().capacity == 2 && said.equals("refused")
                && manager.names().size() == 4 && before == 3 && after == 0;
        System.out.println(ok
                ? "VERDICT: PASS  1 cache for one name under the forced schedule; "
                        + "3 sweepers, 0 after close()"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    private static List<Thread> sweepers() {
        List<Thread> found = new ArrayList<>();
        for (Thread thread : Thread.getAllStackTraces().keySet()) {
            if (thread.getName().equals("cache-sweeper") && thread.isAlive()) {
                found.add(thread);
            }
        }
        return found;
    }
}
