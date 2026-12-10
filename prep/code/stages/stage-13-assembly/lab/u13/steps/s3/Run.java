package lab.u13.steps.s3;

import java.util.concurrent.atomic.AtomicInteger;
import lab.u13.wrong.CheckThenPutManager;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 3: one program, two places that want "the users cache". First with nothing
 * between them, then with a look-then-put registry, then the same registry with two
 * callers arriving together. The schedule is forced, not raced: the first caller's
 * configuration starts the second caller and waits until that thread has finished
 * or is blocked. Nothing here sleeps and nothing is timed.
 */
public class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("no registry: each place builds its own");
        Cache<String, String> login = new CacheBuilder<String, String>()
                .capacity(2).build();
        Cache<String, String> profile = new CacheBuilder<String, String>()
                .capacity(2).build();
        login.put("u1", "ann");
        System.out.println("  login put u1; profile get u1 -> " + profile.get("u1")
                + "   two caches, one name in the programmer's head");

        System.out.println("look, then put: one caller at a time");
        CheckThenPutManager one = new CheckThenPutManager();
        Cache<String, String> a = one.cache("users",
                () -> new CacheBuilder<String, String>().capacity(2));
        Cache<String, String> b = one.cache("users",
                () -> new CacheBuilder<String, String>().capacity(2));
        System.out.println("  two requests for users, the same cache: " + (a == b));

        System.out.println("look, then put: two callers arrive together");
        CheckThenPutManager two = new CheckThenPutManager();
        AtomicInteger configured = new AtomicInteger();
        Object[] got = new Object[2];
        String[] secondState = new String[1];
        Thread second = new Thread(() -> {
            Cache<String, String> mine = two.cache("users", () -> {
                configured.incrementAndGet();
                return new CacheBuilder<String, String>().capacity(2);
            });
            mine.put("u1", "ann");
            got[1] = mine;
        }, "second");
        Cache<String, String> first = two.cache("users", () -> {
            configured.incrementAndGet();
            // the first caller has looked and found nothing; before it puts, the
            // second caller runs until it can go no further
            second.start();
            while (second.getState() != Thread.State.TERMINATED
                    && second.getState() != Thread.State.BLOCKED) {
                Thread.onSpinWait();
            }
            secondState[0] = second.getState().toString();
            return new CacheBuilder<String, String>().capacity(2);
        });
        second.join();
        got[0] = first;
        @SuppressWarnings("unchecked")
        Cache<String, String> seconds = (Cache<String, String>) got[1];
        Cache<String, String> later = two.cache("users",
                () -> new CacheBuilder<String, String>().capacity(2));
        System.out.println("  while the first caller was configuring, the second "
                + "caller: " + secondState[0]);
        System.out.println("  configurations run: " + configured.get()
                + "   caches built for one name: "
                + (first == seconds ? 1 : 2));
        System.out.println("  the second caller put u1 into its cache; a later "
                + "request for users reads u1 -> " + later.get("u1"));
        boolean lost = first != seconds && later.get("u1") == null
                && configured.get() == 2;
        System.out.println(lost
                ? "VERDICT: PASS  look-then-put built 2 caches for one name; the "
                        + "second caller's write is lost"
                : "VERDICT: FAIL  the forced schedule did not lose the write");
    }
}
