//@file 8
package strategies;

/**
 * When the writes the cache has queued go to the store. The cache always queues in
 * its own order;
 * the policy only says whether the caller that just wrote must empty the queue
 * before it returns.
 */
public interface WritePolicy {
    boolean flushNow(int queued);
}
