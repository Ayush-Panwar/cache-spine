//@file 6
package strategies;

/**
 * What one entry costs of the capacity. With no weigher every entry weighs 1 and
 * the capacity is a count.
 */
public interface Weigher<K, V> {
    int weigh(K key, V value);
}
