//@file 8
package repository;

/**
 * The system of record behind the cache. It is slow and it can fail; the cache
 * never calls it while holding its lock.
 */
public interface Store<K, V> {
    V read(K key) throws Exception;

    void write(K key, V value) throws Exception;

    void delete(K key) throws Exception;
}
