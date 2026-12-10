//@file 8
package strategies;

/**
 * Writes wait in the queue until there are `batch` of them, or until someone calls
 * flush.
 */
public final class WriteBehind implements WritePolicy {
    private final int batch;

    public WriteBehind(int batch) {
        this.batch = batch;
    }

    public boolean flushNow(int queued) {
        return queued >= batch;
    }
}
