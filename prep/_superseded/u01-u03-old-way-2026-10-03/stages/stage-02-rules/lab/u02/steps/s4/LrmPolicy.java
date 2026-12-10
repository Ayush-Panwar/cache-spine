package lab.u02.steps.s4;

import strategies.LruPolicy;

/** The key written longest ago leaves. It is LRU that does not hear a read. */
public class LrmPolicy<K> extends LruPolicy<K> {
    @Override
    public void onRead(K key) {
    }
}
