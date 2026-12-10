package models;

import java.util.List;

/**
 * A read-only copy of both halves of the cache, for a test to compare.
 * The lists are copies: holding one cannot change the cache.
 */
public record Audit<K>(
    int capacity, List<K> indexKeys, List<K> ruleKeysColdFirst) { }
