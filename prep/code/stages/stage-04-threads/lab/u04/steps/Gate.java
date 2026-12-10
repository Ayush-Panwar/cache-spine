package lab.u04.steps;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import models.Node;
import strategies.EvictionPolicy;
import strategies.ExpiryPolicy;

/**
 * How a schedule is FORCED here, and not raced and hoped for. The cache calls its
 * eviction rule and its expiry policy in the middle of get and put. A gate wraps
 * either one and can stop one named thread at one named call, for as long as the
 * test wants; every other thread passes. It also counts how many threads are inside
 * the rule at the same moment.
 */
public final class Gate {
    private static final class Stop {
        final String point;
        final CountDownLatch arrived = new CountDownLatch(1);
        final CountDownLatch go = new CountDownLatch(1);

        Stop(String point) {
            this.point = point;
        }
    }

    private final Map<String, Stop> stops = new ConcurrentHashMap<>();
    private final Map<String, Stop> armed = new ConcurrentHashMap<>();
    private volatile String last;
    private final AtomicInteger inside = new AtomicInteger();
    private final AtomicInteger most = new AtomicInteger();
    private volatile EvictionPolicy<?, ?> watched;

    /** Stop the thread of that name the next time it makes that call. */
    public void stop(String thread, String point) {
        Stop stop = new Stop(point);
        stops.put(thread, stop);
        armed.put(thread, stop);
        last = thread;
    }

    /** Wait until the thread armed last has arrived at its stop. */
    public boolean awaitStopped() throws InterruptedException {
        return awaitStopped(last);
    }

    public boolean awaitStopped(String thread) throws InterruptedException {
        return stops.get(thread).arrived.await(5, TimeUnit.SECONDS);
    }

    public void release() {
        release(last);
    }

    public void release(String thread) {
        stops.get(thread).go.countDown();
    }

    /** The most threads that were inside the rule at one moment. */
    public int most() {
        return most.get();
    }

    /** The keys the wrapped rule holds, coldest first, read without the cache. */
    public List<Object> order() {
        List<Object> keys = new ArrayList<>();
        for (Node<?, ?> node : watched.coldFirst()) keys.add(node.key);
        return keys;
    }

    private void pass(String here) {
        String me = Thread.currentThread().getName();
        Stop stop = armed.get(me);
        if (stop == null || !stop.point.equals(here)) return;
        armed.remove(me);
        stop.arrived.countDown();
        try {
            stop.go.await(10, TimeUnit.SECONDS);
        } catch (InterruptedException end) {
            Thread.currentThread().interrupt();
        }
    }

    private void enter(String here) {
        most.accumulateAndGet(inside.incrementAndGet(), Math::max);
        pass(here);
    }

    public <K, V> EvictionPolicy<K, V> rule(EvictionPolicy<K, V> inner) {
        watched = inner;
        return new EvictionPolicy<>() {
            public void onInsert(Node<K, V> node) {
                enter("onInsert");
                try {
                    inner.onInsert(node);
                } finally {
                    inside.decrementAndGet();
                }
            }

            public void onAccess(Node<K, V> node) {
                enter("onAccess");
                try {
                    inner.onAccess(node);
                } finally {
                    inside.decrementAndGet();
                }
            }

            public void onRemove(Node<K, V> node) {
                enter("onRemove");
                try {
                    inner.onRemove(node);
                } finally {
                    inside.decrementAndGet();
                }
            }

            public Iterable<Node<K, V>> coldFirst() {
                return inner.coldFirst();
            }
        };
    }

    public ExpiryPolicy expiry(ExpiryPolicy inner) {
        return new ExpiryPolicy() {
            public long afterCreate(long now, long ttl) {
                pass("afterCreate");
                return inner.afterCreate(now, ttl);
            }

            public long afterUpdate(long now, long ttl, long current) {
                pass("afterUpdate");
                return inner.afterUpdate(now, ttl, current);
            }

            public long afterRead(long now, long ttl, long current) {
                return inner.afterRead(now, ttl, current);
            }
        };
    }
}
