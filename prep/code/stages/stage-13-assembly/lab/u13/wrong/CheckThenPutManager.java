package lab.u13.wrong;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Supplier;
import services.Cache;
import services.CacheBuilder;

/**
 * The registry most people write first: look, and if the name is not there, build
 * and put. Two steps. Between them another caller can do the same.
 */
public final class CheckThenPutManager {
    private final Map<String, Cache<?, ?>> caches = new HashMap<>();

    @SuppressWarnings("unchecked")
    public <K, V> Cache<K, V> cache(String name,
            Supplier<CacheBuilder<K, V>> configuration) {
        if (!caches.containsKey(name)) {
            caches.put(name, configuration.get().build());
        }
        return (Cache<K, V>) caches.get(name);
    }

    public Set<String> names() {
        return new TreeSet<>(caches.keySet());
    }
}
