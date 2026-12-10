import java.util.List;
import services.Cache;
import strategies.Policies;

/**
 * The tab keeper, in the interviewer's words. Underneath it is a cache: a page is
 * found by its url, a limit makes one leave, and the one that leaves is the one not
 * looked at for longest. Every method here is one call on the cache.
 */
public final class TabKeeper {
    private final Cache<String, String> cache;

    public TabKeeper(int limit) {
        this(limit, "LRU");
    }

    /** The rule that picks the tab to drop, by name: "LRU" or "LFU". */
    public TabKeeper(int limit, String rule) {
        cache = new Cache<>(limit, Policies.byName(rule));
    }

    /** A page was loaded: keep it. A url already kept gets the new page. */
    public void open(String url, String page) {
        cache.put(url, page);
    }

    /** The user looks at a tab: its page, or null when it is not in memory. */
    public String visit(String url) {
        return cache.get(url);
    }

    public int count() {
        return cache.size();
    }

    /** The urls in memory, the next one to be dropped first. */
    public List<String> urls() {
        return cache.keys();
    }
}
