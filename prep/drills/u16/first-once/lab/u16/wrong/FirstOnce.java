import java.util.List;
import services.Cache;
import services.CacheBuilder;

/**
 * visit(user) and firstOnce(): the earliest visitor who has come exactly once.
 * The once-only users are a cache with no capacity and the rule "first in, first
 * out". A second visit takes the user out.
 */
public final class FirstOnce {
    private final Cache<String, Boolean> once =
            new CacheBuilder<String, Boolean>().policy("FIFO").build();

    public synchronized void visit(String user) {
        if (once.remove(user) != null) {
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
