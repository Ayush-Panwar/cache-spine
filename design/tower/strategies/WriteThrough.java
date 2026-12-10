//@file 8
package strategies;

/** Every write reaches the store before the put that made it returns. */
public final class WriteThrough implements WritePolicy {
    public boolean flushNow(int queued) {
        return true;
    }
}
