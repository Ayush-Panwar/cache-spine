package lab.u01.steps.s3;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/** Step 3. The order of use in a plain list of keys, coldest first. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, V> map = new HashMap<>();
    private final List<K> order = new ArrayList<>();
    long touched;                             // list cells looked at or shifted

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        if (!map.containsKey(key)) return null;
        use(key);
        return map.get(key);
    }

    public void put(K key, V value) {
        if (map.containsKey(key)) use(key);
        else order.add(key);
        map.put(key, value);
        if (map.size() > capacity) map.remove(order.remove(0));
    }

    /** Move the key to the hot end. The list has to be searched for it first. */
    private void use(K key) {
        int at = 0;
        while (!order.get(at).equals(key)) at++;
        touched += at + 1;                    // the cells the search looked at
        touched += order.size() - at - 1;     // the cells remove(at) shifts left
        order.remove(at);
        order.add(key);
    }

    /** The keys, the one that would leave first at the front. */
    public List<K> keys() {
        return new ArrayList<>(order);
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("put a=1, put b=2      keys " + cache.keys());
        System.out.println("get a -> " + cache.get("a")
            + "            keys " + cache.keys());
        cache.put("c", 3);
        System.out.println("put c=3               keys " + cache.keys());
        boolean right = cache.keys().equals(List.of("a", "c"));

        System.out.println();
        System.out.println("the cost of one get, counted in list cells touched");
        boolean linear = true;
        for (int n : new int[] {1_000, 10_000, 100_000}) {
            Cache<Integer, Integer> big = new Cache<>(n);
            for (int i = 0; i < n; i++) big.put(i, i);
            big.touched = 0;
            Random random = new Random(1);
            int gets = 1_000;
            for (int i = 0; i < gets; i++) big.get(random.nextInt(n));
            long perGet = big.touched / gets;
            System.out.printf(
                "  %,7d entries   %,d gets   %,11d cells   %,7d per get%n",
                n, gets, big.touched, perGet);
            linear &= perGet == n;
        }
        System.out.println("VERDICT: " + (right && linear ? "PASS" : "FAIL")
            + "  step 3 evicts the right key, and one get touches the whole list");
    }
}
