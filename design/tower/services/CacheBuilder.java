//@file 3
package services;

import java.nio.file.Path;                            //@16
import java.util.ArrayList;                           //@12
import java.util.List;                                //@12
import java.util.function.Supplier;
import java.util.function.ToLongBiFunction;           //@10
import java.util.function.UnaryOperator;              //@12
import models.Clock;
import repository.Codec;                              //@16
import repository.Store;                              //@8
import strategies.EvictionPolicy;
import strategies.ExpireAfterAccess;
import strategies.ExpireAfterWrite;
import strategies.ExpiryPolicy;
import strategies.Loader;                             //@7
import strategies.LruPolicy;
import strategies.PinningPolicy;                      //@12
import strategies.Policies;
import strategies.RemovalListener;                    //@5
import strategies.TinyLfuPolicy;                      //@12
import strategies.Weigher;                            //@6
import strategies.WriteBehind;                        //@8
import strategies.WritePolicy;                        //@8
import strategies.WriteThrough;                       //@8

/**
 * Everything a cache can be configured with, each with a default that changes
 * nothing: no
 * capacity means nothing is evicted, no time to live means nothing expires. One
 * builder builds one cache.
 */
public final class CacheBuilder<K, V> {
    int capacity = Integer.MAX_VALUE;
    Supplier<EvictionPolicy<K, V>> policy = LruPolicy::new;
    Clock clock = Clock.SYSTEM;
    long defaultTtl = Cache.NO_TTL;
    ExpiryPolicy expiry = new ExpireAfterWrite();
    long sweepEvery;                                                           //@4
    RemovalListener<K, V> listener;                                            //@5
    Weigher<K, V> weigher = (key, value) -> 1;                                 //@6
    Loader<K, V> loader;                                                       //@7
    long negativeTtl;                                                          //@7
    Store<K, V> store;                                                         //@8
    WritePolicy writePolicy;                                                   //@8
    boolean recompute;                                                         //@9
    ToLongBiFunction<K, V> cost = (key, value) -> 1;                           //@10
    boolean skipParents;                                                       //@10
    boolean leastImpact;                                                       //@10
    final List<UnaryOperator<EvictionPolicy<K, V>>> wrappers = new ArrayList<>();          //@12
    boolean pinning;                                                           //@12
    Path journalDir;                                                           //@16
    Codec<K> keyCodec;                                                         //@16
    Codec<V> valueCodec;                                                       //@16

    public CacheBuilder<K, V> capacity(int capacity) {
        this.capacity = capacity;
        return this;
    }

    /**
     * The eviction rule, as something that makes a new one: a rule holds the order
     * of one cache and is never shared.
     */
    public CacheBuilder<K, V> policy(Supplier<EvictionPolicy<K, V>> policy) {
        this.policy = policy;
        return this;
    }

    public CacheBuilder<K, V> policy(String name) {
        Policies.byName(name);
        this.policy = () -> Policies.byName(name);
        return this;
    }

    public CacheBuilder<K, V> clock(Clock clock) {
        this.clock = clock;
        return this;
    }

    /**
     * Every entry put without its own time to live gets this one, counted from its
     * last write.
     */
    public CacheBuilder<K, V> expireAfterWrite(long ttl) {
        this.defaultTtl = ttl;
        this.expiry = new ExpireAfterWrite();
        return this;
    }

    /** As expireAfterWrite, and every read starts the time again. */
    public CacheBuilder<K, V> expireAfterAccess(long ttl) {
        this.defaultTtl = ttl;
        this.expiry = new ExpireAfterAccess();
        return this;
    }

    public CacheBuilder<K, V> expiry(ExpiryPolicy expiry) {
        this.expiry = expiry;
        return this;
    }

    //@4{
    /** Clear the expired from a background thread, every so many milliseconds. */
    public CacheBuilder<K, V> sweepEvery(long millis) {
        this.sweepEvery = millis;
        return this;
    }
    //@}

    //@5{
    public CacheBuilder<K, V> listener(RemovalListener<K, V> listener) {
        this.listener = listener;
        return this;
    }
    //@}

    //@6{
    /**
     * With a weigher the capacity is a budget in the weigher's units, not a count
     * of entries.
     */
    public CacheBuilder<K, V> weigher(Weigher<K, V> weigher) {
        this.weigher = weigher;
        return this;
    }
    //@}

    //@7{
    public CacheBuilder<K, V> loader(Loader<K, V> loader) {
        this.loader = loader;
        return this;
    }

    /** Remember, for this long, that the loader found nothing for a key. */
    public CacheBuilder<K, V> rememberAbsent(long ttl) {
        this.negativeTtl = ttl;
        return this;
    }
    //@}

    //@8{
    /**
     * A store behind the cache: a miss reads it, and every write reaches it before
     * the put returns.
     */
    public CacheBuilder<K, V> store(Store<K, V> store) {
        this.store = store;
        if (writePolicy == null) writePolicy = new WriteThrough();
        return this;
    }

    public CacheBuilder<K, V> writePolicy(WritePolicy writePolicy) {
        this.writePolicy = writePolicy;
        return this;
    }

    /** Writes wait in a queue and reach the store `batch` at a time. */
    public CacheBuilder<K, V> writeBehind(int batch) {
        return writePolicy(new WriteBehind(batch));
    }
    //@}

    //@9{
    /**
     * When a value changes, load again what was computed from it, instead of
     * dropping it.
     */
    public CacheBuilder<K, V> recomputeDependents() {
        this.recompute = true;
        return this;
    }
    //@}

    //@10{
    /**
     * What an entry costs to compute again. Used when the victim is chosen by least
     * impact.
     */
    public CacheBuilder<K, V> cost(ToLongBiFunction<K, V> cost) {
        this.cost = cost;
        return this;
    }

    /** Never evict an entry that live entries are computed from. */
    public CacheBuilder<K, V> skipParents() {
        this.skipParents = true;
        return this;
    }

    /**
     * Evict the entry whose loss costs least to make good; the rule only breaks
     * ties.
     */
    public CacheBuilder<K, V> leastImpact() {
        this.leastImpact = true;
        return this;
    }
    //@}

    //@12{
    /**
     * Put a wrapper around the rule. Wrappers are applied in the order they are
     * added: the last one is outermost.
     */
    public CacheBuilder<K, V> wrap(UnaryOperator<EvictionPolicy<K, V>> wrapper) {
        this.wrappers.add(wrapper);
        return this;
    }

    public CacheBuilder<K, V> admission() {
        return wrap(TinyLfuPolicy::new);
    }

    public CacheBuilder<K, V> pinning() {
        this.pinning = true;
        return wrap(PinningPolicy::new);
    }
    //@}

    //@16{
    /**
     * Keep a log and snapshots in this directory, and rebuild the cache from them
     * when it is built.
     */
    public CacheBuilder<K, V> durable(Path dir, Codec<K> keys, Codec<V> values) {
        this.journalDir = dir;
        this.keyCodec = keys;
        this.valueCodec = values;
        return this;
    }
    //@}

    //@13{
    /**
     * A configuration that cannot mean anything is refused here, before a cache
     * exists.
     */
    private void validate() {
        boolean bounded = capacity != Integer.MAX_VALUE;
        if (writePolicy != null && store == null) {
            throw new IllegalStateException("a write policy needs a store");
        }
        if (recompute && loader == null && store == null) {
            throw new IllegalStateException("recomputing dependents needs a "
                    + "loader");
        }
        if (negativeTtl > 0 && loader == null && store == null) {
            throw new IllegalStateException("remembering an absence needs a "
                    + "loader");
        }
        if (!bounded && (skipParents || leastImpact || pinning
                || !wrappers.isEmpty())) {
            throw new IllegalStateException("eviction options on a cache with no "
                    + "capacity: nothing is ever evicted");
        }
    }
    //@}

    public Cache<K, V> build() {
        validate();                                                            //@13
        return new Cache<>(this);
    }
}
