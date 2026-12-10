package models;

import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;

/**
 * A query as a cache key: what was asked, in one form whatever order the caller
 * gave it in, and fixed from the moment it is built.
 */
public final class QueryKey {
    private final String resource;
    private final TreeMap<String, String> filters;
    private final int page;
    private final int hash;

    public QueryKey(String resource, Map<String, String> filters, int page) {
        this.resource = Objects.requireNonNull(resource);
        // a copy, so the caller's map can change; sorted, so two orders are one key
        this.filters = new TreeMap<>(filters);
        this.page = page;
        this.hash = Objects.hash(resource, this.filters, page);
    }

    @Override
    public boolean equals(Object other) {
        if (!(other instanceof QueryKey that)) return false;
        return page == that.page && resource.equals(that.resource)
                && filters.equals(that.filters);
    }

    @Override
    public int hashCode() {
        return hash;
    }

    @Override
    public String toString() {
        return resource + filters + "#" + page;
    }
}
