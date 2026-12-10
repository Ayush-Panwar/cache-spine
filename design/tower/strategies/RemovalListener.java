//@file 5
package strategies;

import models.RemovalEvent;

/**
 * Told once for every entry, or old value, that leaves. Never called while the
 * cache holds its lock.
 */
public interface RemovalListener<K, V> {
    void onRemoval(RemovalEvent<K, V> event);
}
