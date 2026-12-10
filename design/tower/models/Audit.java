//@file 1
package models;

import java.util.ArrayList;
import java.util.HashMap;      //@3
import java.util.HashSet;      //@7
import java.util.List;
import java.util.Map;          //@3
import java.util.Set;          //@7

/**
 * A read-only copy of the cache's inside, taken in one go. The invariant sheet
 * reads this and nothing else.
 */
public final class Audit<K> {
    public int capacity;
    public List<K> index = new ArrayList<>();             // the keys the map holds
    // the keys the list holds, coldest first    //@1-1
    public List<K> order = new ArrayList<>();    //@1-1
    // the keys the rule holds, coldest first    //@2
    public List<K> order = new ArrayList<>();    //@2
    public long now;                                      //@3
    // live entries that expire, and when    //@3
    public Map<K, Long> deadlines = new HashMap<>();    //@3
    // the earliest heap pair of each key    //@3
    public Map<K, Long> heap = new HashMap<>();    //@3
    public CacheStats stats;                              //@5
    // events queued and not yet told    //@5
    public int undelivered;    //@5
    public long weight;                                   //@6
    public Map<K, Integer> weights = new HashMap<>();     //@6
    public Set<K> loading = new HashSet<>();              //@7
    public Set<K> dirty = new HashSet<>();                //@8
    // writes waiting for the store    //@8
    public int queued;    //@8
    // child -> what it is computed from    //@9
    public Map<K, Set<K>> parents = new HashMap<>();    //@9
    public Set<K> pinned = new HashSet<>();               //@12
}
