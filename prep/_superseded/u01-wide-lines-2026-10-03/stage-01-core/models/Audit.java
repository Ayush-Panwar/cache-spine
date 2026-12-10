package models;

import java.util.ArrayList;
import java.util.List;

/** A read-only copy of the cache's inside, taken in one go. The invariant sheet reads this and nothing else. */
public final class Audit<K> {
    public int capacity;
    public List<K> index = new ArrayList<>();             // the keys the map holds
    public List<K> order = new ArrayList<>();             // the keys the rule holds, coldest first
}
