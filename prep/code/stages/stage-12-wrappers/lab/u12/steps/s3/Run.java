package lab.u12.steps.s3;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import strategies.FifoPolicy;

/**
 * Step 3: CacheBuilder takes wrappers as functions from a rule to a rule, and the
 * cache's own wrap(rule) applies them at both install sites. pinning() adds the
 * pinning wrapper and switches pin and unpin on. The two silent losses of step 2,
 * run again; then a pinned entry against a budget in bytes.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("CacheBuilder.pinning(), then the rule is changed");
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .pinning().build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.pin("a");
        cache.setPolicy(new FifoPolicy<>());
        cache.put("c", "3");
        Out.line("  pin a, setPolicy, put c   coldest first " + cache.keys()
                + "   pinned " + cache.audit().pinned + "   sheet "
                + Invariants.check(cache.audit()));
        boolean kept = cache.keys().equals(List.of("a", "c"));

        Out.line("no pinning(): pin is refused, not ignored");
        String message = "";
        try {
            new CacheBuilder<String, String>().capacity(2).build().pin("a");
        } catch (IllegalStateException refused) {
            message = refused.getMessage();
        }
        Out.line("  pin a threw: " + message);
        boolean threw = message.equals("this cache was built without pinning");

        Out.line("a budget of 10 bytes; a weighs 8 and is pinned");
        List<String> heard = new ArrayList<>();
        Cache<String, String> bytes = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length()).pinning()
                .listener(event -> heard.add(event.toString())).build();
        bytes.put("a", "aaaaaaaa");
        bytes.pin("a");
        String before = bytes.keys() + " weight " + bytes.audit().weight;
        bytes.put("b", "bbbbb");
        String after = bytes.keys() + " weight " + bytes.audit().weight;
        Out.line("  before                " + before);
        Out.line("  put b, 5 bytes        " + after + "   rejected "
                + bytes.stats().rejected + "   heard " + heard);
        bytes.put("b", "bb");
        Out.line("  put b, 2 bytes        " + bytes.keys() + " weight "
                + bytes.audit().weight + "   rejected " + bytes.stats().rejected);
        boolean stuck = before.equals(after) && heard.isEmpty()
                && bytes.stats().rejected == 1 && bytes.audit().weight == 10;

        Out.line(kept && threw && stuck
                ? "VERDICT: PASS  the pin outlived setPolicy; pin without pinning() "
                        + "threw; a put of 5 bytes refused"
                : "VERDICT: FAIL  kept " + kept + ", threw " + threw + ", stuck "
                        + stuck);
    }
}
