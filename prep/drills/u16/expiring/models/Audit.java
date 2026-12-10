package models;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * A read-only copy of the cache's inside, taken in one go. The invariant sheet
 * reads this and nothing else.
 */
public final class Audit<K> {
    public int capacity;
    public List<K> index = new ArrayList<>();             // the keys the map holds
    // the keys the rule holds, coldest first
    public List<K> order = new ArrayList<>();
    public long now;
    // live entries that expire, and when
    public Map<K, Long> deadlines = new HashMap<>();
    // the earliest heap pair of each key
    public Map<K, Long> heap = new HashMap<>();
    public CacheStats stats;
    // events queued and not yet told
    public int undelivered;
    public long weight;
    public Map<K, Integer> weights = new HashMap<>();
    public Set<K> loading = new HashSet<>();
    public Set<K> dirty = new HashSet<>();
    // writes waiting for the store
    public int queued;
    // child -> what it is computed from
    public Map<K, Set<K>> parents = new HashMap<>();
    public Set<K> pinned = new HashSet<>();
}
