//@file 13
package services;

import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * Named caches. The first request for a name builds the cache from the
 * configuration given; every
 * later request for that name gets the same cache. Get-or-create is one atomic
 * step.
 */
public final class CacheManager {
    private final Map<String, Cache<?, ?>> caches = new ConcurrentHashMap<>();

    @SuppressWarnings("unchecked")
    public <K, V> Cache<K, V> cache(String name,
            Supplier<CacheBuilder<K, V>> configuration) {
        return (Cache<K, V>) caches.computeIfAbsent(name, n -> configuration.get()
                .build());
    }

    public Set<String> names() {
        return new TreeSet<>(caches.keySet());
    }

    public void close() {
        for (Cache<?, ?> cache : caches.values()) cache.close();
    }
}
