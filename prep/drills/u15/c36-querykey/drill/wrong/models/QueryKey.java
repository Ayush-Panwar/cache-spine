package models;

import java.util.Map;

/**
 * The wrong version: the three fields a query has, and nothing else. It compiles
 * and it stores. Two keys built from the same query are two different objects, so
 * the second one never finds what the first one stored.
 */
public final class QueryKey {
    private final String resource;
    private final Map<String, String> filters;
    private final int page;

    public QueryKey(String resource, Map<String, String> filters, int page) {
        this.resource = resource;
        this.filters = filters;
        this.page = page;
    }

    @Override
    public String toString() {
        return resource + filters + "#" + page;
    }
}
