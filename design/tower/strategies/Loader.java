//@file 7
package strategies;

/**
 * Where a value comes from on a miss. Null means "there is no such thing". It may
 * be slow and it may throw.
 */
public interface Loader<K, V> {
    V load(K key) throws Exception;
}
