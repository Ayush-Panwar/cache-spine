//@file 7
package models;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;

/**
 * One load in flight for one key. The thread that created it runs the loader; the
 * others wait here.
 */
public final class Load<V> {
    public final Thread leader = Thread.currentThread();
    public boolean running;        // the leader has entered the loader
    // the key was written or removed while the load ran: do not store the result
    public boolean overtaken;
    private final CompletableFuture<V> result = new CompletableFuture<>();

    public void complete(V value) {
        result.complete(value);
    }

    public void fail(Exception failure) {
        result.completeExceptionally(failure);
    }

    public V await() {
        try {
            return result.join();
        } catch (CompletionException e) {
            throw new IllegalStateException("load failed", e.getCause());
        }
    }
}
