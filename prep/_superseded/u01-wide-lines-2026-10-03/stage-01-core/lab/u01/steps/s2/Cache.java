package lab.u01.steps.s2;

import java.util.HashMap;
import java.util.Map;

/** Step 2. A capacity. With one key too many, some key leaves. Which? Any. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, V> map = new HashMap<>();

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        return map.get(key);
    }

    public void put(K key, V value) {
        map.put(key, value);
        if (map.size() > capacity) {
            K victim = map.keySet().iterator().next();      // any key at all
            map.remove(victim);
            System.out.println("  one too many: " + victim + " leaves");
        }
    }

    public int size() {
        return map.size();
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("put a=1, put b=2      size " + cache.size());
        System.out.println("get a -> " + cache.get("a")
            + "            a was just used");
        System.out.println("put c=3");
        cache.put("c", 3);
        Integer a = cache.get("a");
        System.out.println("get a -> " + a + "         size " + cache.size());
        boolean asExpected = cache.size() == 2 && a == null;
        System.out.println("VERDICT: " + (asExpected ? "PASS" : "FAIL")
            + "  step 2 stays at 2 entries, and threw out a, the key used last");
    }
}
