package services;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * One cache per tenant, each with its own capacity. The capacities are data: a map
 * from a tenant to a number, looked up when the tenant's cache is first asked for.
 * The manager does the get-or-create; this class only knows the numbers.
 */
public final class TenantCaches {
    private final CacheManager manager;
    private final int defaultCapacity;
    private final Map<String, Integer> capacities = new ConcurrentHashMap<>();

    public TenantCaches(CacheManager manager, int defaultCapacity) {
        this.manager = manager;
        this.defaultCapacity = defaultCapacity;
    }

    /** Refused below one, and refused once the tenant's cache exists. */
    public void capacity(String tenant, int capacity) {
        if (capacity < 1) {
            throw new IllegalArgumentException("a tenant's capacity is at least 1");
        }
        if (manager.names().contains(tenant)) {
            throw new IllegalStateException("the cache of " + tenant
                    + " already exists");
        }
        capacities.put(tenant, capacity);
    }

    public Cache<String, String> of(String tenant) {
        return manager.cache(tenant, () -> new CacheBuilder<String, String>()
                .capacity(capacities.getOrDefault(tenant, defaultCapacity)));
    }
}
