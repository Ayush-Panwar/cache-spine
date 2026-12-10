package lab.u07.steps.s3;

import java.util.concurrent.CompletableFuture;

/**
 * One load in flight for one key. The thread that created it runs the loader; the
 * others wait here.
 */
public final class Load<V> {
    public final Thread leader = Thread.currentThread();
    private final CompletableFuture<V> result = new CompletableFuture<>();

    public void complete(V value) {
        result.complete(value);
    }

    public V await() {
        return result.join();
    }
}
