import java.util.HashSet;
import java.util.List;
import java.util.Set;
import services.Cache;
import services.CacheBuilder;

/**
 * visit(user) and firstOnce(): the earliest visitor who has come exactly once.
 * The once-only users are a cache with no capacity and the rule "first in, first
 * out". A set remembers who came back, so nobody is counted as new twice.
 */
public final class FirstOnce {
    private final Cache<String, Boolean> once =
            new CacheBuilder<String, Boolean>().policy("FIFO").build();
    private final Set<String> repeated = new HashSet<>();

    public synchronized void visit(String user) {
        if (repeated.contains(user)) return;
        if (once.remove(user) != null) {
            repeated.add(user);
            return;
        }
        once.put(user, Boolean.TRUE);
    }

    /** The earliest visitor with exactly one visit, or null if there is none. */
    public synchronized String firstOnce() {
        return once.eldest();
    }

    /** Everyone with exactly one visit, the earliest first. */
    public synchronized List<String> waiting() {
        return once.keys();
    }
}
