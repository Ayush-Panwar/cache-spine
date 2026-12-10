package lab.u12.steps.s2;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import strategies.FifoPolicy;
import strategies.LruPolicy;
import strategies.PinningPolicy;

/**
 * Step 2: a flag on the node, pin and unpin on the cache, and a wrapper that
 * answers protects from the flag. The caller puts the wrapper on by hand, through
 * policy(...). Three runs that work, and two ways the caller loses the protection
 * without being told.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("the caller wraps the rule by hand: policy(() -> new "
                + "PinningPolicy<>(new LruPolicy<>()))");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .policy(() -> new PinningPolicy<>(new LruPolicy<>()))
                .listener(event -> heard.add(event.toString())).build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.pin("a");
        cache.put("c", "3");
        Out.line("  pin a, put c          coldest first " + cache.keys()
                + "   heard " + heard);
        boolean spared = cache.keys().equals(List.of("a", "c"))
                && heard.equals(List.of("EVICTED b=2"));

        heard.clear();
        cache.pin("c");
        cache.put("d", "4");
        Out.line("  pin c too, put d      coldest first " + cache.keys()
                + "   rejected " + cache.stats().rejected + "   heard " + heard
                + "   sheet " + Invariants.check(cache.audit()));
        boolean refused = cache.keys().equals(List.of("a", "c"))
                && cache.stats().rejected == 1 && heard.isEmpty()
                && cache.peek("d") == null;

        cache.unpin("a");
        cache.put("d", "4");
        Out.line("  unpin a, put d        coldest first " + cache.keys()
                + "   heard " + heard);
        boolean released = heard.equals(List.of("EVICTED a=1"));

        Out.line("the caller forgot the wrapper: new CacheBuilder().capacity(2)"
                + ".build()");
        Cache<String, String> bare = new CacheBuilder<String, String>().capacity(2)
                .build();
        bare.put("a", "1");
        bare.put("b", "2");
        boolean said = bare.pin("a");
        bare.put("c", "3");
        Out.line("  pin a said " + said + ", put c    coldest first "
                + bare.keys());
        boolean ignored = said && bare.peek("a") == null;

        Out.line("the caller changed the rule: setPolicy(new FifoPolicy<>())");
        Cache<String, String> changed = new CacheBuilder<String, String>()
                .capacity(2)
                .policy(() -> new PinningPolicy<>(new LruPolicy<>())).build();
        changed.put("a", "1");
        changed.put("b", "2");
        changed.pin("a");
        changed.setPolicy(new FifoPolicy<>());
        changed.put("c", "3");
        Out.line("  pin a, setPolicy, put c   coldest first " + changed.keys());
        boolean dropped = changed.peek("a") == null;

        Out.line(spared && refused && released && ignored && dropped
                ? "VERDICT: PASS  a pinned entry spared; all pinned: put refused; "
                        + "the pin lost in silence 2 ways"
                : "VERDICT: FAIL  spared " + spared + ", refused " + refused
                        + ", released " + released + ", ignored " + ignored
                        + ", dropped " + dropped);
    }
}
