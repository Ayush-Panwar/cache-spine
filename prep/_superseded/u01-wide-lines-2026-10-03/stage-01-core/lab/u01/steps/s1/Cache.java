package lab.u01.steps.s1;

import java.util.HashMap;
import java.util.Map;

/** Step 1. A map with two methods. It works, and it never forgets anything. */
public class Cache<K, V> {
    private final Map<K, V> map = new HashMap<>();

    public V get(K key) {
        return map.get(key);
    }

    public void put(K key, V value) {
        map.put(key, value);
    }

    public int size() {
        return map.size();
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>();
        String[] keys = {"a", "b", "c", "d", "e"};
        for (int i = 0; i < keys.length; i++) cache.put(keys[i], i + 1);
        System.out.println("put a, b, c, d, e     size " + cache.size());
        System.out.println("get a -> " + cache.get("a"));
        System.out.println("get z -> " + cache.get("z"));
        System.out.println("we wanted room for 2 and it holds " + cache.size());
        boolean asExpected = cache.size() == 5 && cache.get("z") == null;
        System.out.println("VERDICT: " + (asExpected ? "PASS" : "FAIL")
            + "  step 1 keeps every key it is given: " + cache.size() + " of 5");
    }
}
