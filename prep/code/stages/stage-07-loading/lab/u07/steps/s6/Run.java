package lab.u07.steps.s6;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Step 6. A loader that asks the cache for the key it is loading. On step 5's cache
 * the inner get finds the load in flight, sees that this thread started it, and
 * calls the loader again, which asks again. On this step's cache the inner get is
 * refused. Then a loader that asks for a DIFFERENT key, which is allowed. One
 * thread. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("step 5's cache: the loader for k asks the cache for k");
        AtomicInteger calls5 = new AtomicInteger();
        List<lab.u07.steps.s5.Cache<String, String>> self5 = new ArrayList<>();
        lab.u07.steps.s5.Cache<String, String> round =
                new lab.u07.steps.s5.CacheBuilder<String, String>()
                        .capacity(10)
                        .loader(key -> {
                            calls5.incrementAndGet();
                            return self5.get(0).get(key);
                        })
                        .build();
        self5.add(round);
        String ended5;
        try {
            ended5 = "returned " + round.get("k");
        } catch (StackOverflowError deep) {
            ended5 = "StackOverflowError";
        } catch (RuntimeException thrown) {
            ended5 = thrown.toString();
        }
        boolean many = calls5.get() > 100;
        System.out.println("  get k ended in: " + ended5);
        System.out.println("  the loader was entered more than 100 times: "
                + (many ? "yes" : "no"));
        System.out.println("  loads still registered: " + round.audit().loading);

        System.out.println("this step's cache: the same loader");
        AtomicInteger calls6 = new AtomicInteger();
        List<Cache<String, String>> self6 = new ArrayList<>();
        Cache<String, String> refused = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    calls6.incrementAndGet();
                    return self6.get(0).get(key);
                })
                .build();
        self6.add(refused);
        String ended6;
        try {
            ended6 = "returned " + refused.get("k");
        } catch (IllegalStateException failed) {
            ended6 = failed.getMessage() + " (cause: "
                    + failed.getCause().getMessage() + ")";
        }
        System.out.println("  get k ended in: " + ended6);
        System.out.println("  loader calls: " + calls6.get()
                + "; failures counted: " + refused.stats().loadFailures
                + "; loads still registered: " + refused.audit().loading);

        System.out.println("this step's cache: a loader that asks for another key");
        List<Cache<String, String>> self = new ArrayList<>();
        Cache<String, String> nested = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> key.equals("order")
                        ? "an order of " + self.get(0).get("customer") : "Ada")
                .build();
        self.add(nested);
        String order = nested.get("order");
        System.out.println("  get order -> " + order + "; the cache holds "
                + nested.keys() + "; loads counted: " + nested.stats().loads);

        boolean right = ended5.equals("StackOverflowError") && many
                && ended6.equals("load failed: k (cause: the loader for k asked the"
                + " cache for k)") && calls6.get() == 1
                && refused.audit().loading.isEmpty()
                && "an order of Ada".equals(order) && nested.stats().loads == 2;
        System.out.println(right
                ? "VERDICT: PASS  its own key: a stack overflow before, a named"
                + " failure after; another key loads"
                : "VERDICT: FAIL  the loader asking for its own key did not behave"
                + " as the page says");
    }
}
