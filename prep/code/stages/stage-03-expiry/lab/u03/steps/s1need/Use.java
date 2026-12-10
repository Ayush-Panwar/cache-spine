import services.Cache;

/**
 * Step 1, the need. A caller gives an entry a time to live: ten ticks. This is
 * compiled against unit two's stage, whose put takes a key and a value and nothing
 * else.
 */
public final class Use {
    public static void main(String[] args) {
        Cache<String, String> cache = new Cache<>(3);
        cache.put("b", "2");
        cache.put("a", "1", 10);
        System.out.println(cache.get("a"));
    }
}
