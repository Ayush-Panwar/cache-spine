package lab.u06.steps.s1;

/**
 * Step 1. The cache of the previous stage, as it stands, asked to hold "at most
 * 10 bytes". It has one number, the capacity, and that number counts entries.
 * The program adds up the bytes itself, because the cache cannot be asked.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .build();
        String[][] puts = {{"a", "aaa"}, {"b", "bbb"}, {"c", "ccc"},
            {"d", "ddddd"}, {"big", "xxxxxxxxxxx"}};
        System.out.println("the previous stage's cache, capacity(10), meant as "
                + "10 bytes");
        int bytes = 0;
        for (String[] put : puts) {
            cache.put(put[0], put[1]);
            bytes += put[1].length();
            System.out.println("  put " + put[0] + ", " + put[1].length()
                    + " bytes     keys " + cache.keys() + "   entries "
                    + cache.size() + "   bytes held " + bytes);
        }
        System.out.println("evicted so far: " + cache.stats().exits(
                models.RemovalCause.EVICTED));
        boolean shown = cache.size() == 5 && bytes == 25
                && cache.stats().exits(models.RemovalCause.EVICTED) == 0;
        System.out.println(shown
                ? "VERDICT: PASS  capacity 10 held " + bytes + " bytes in "
                        + cache.size() + " entries, evicted nothing: it "
                        + "counts entries"
                : "VERDICT: FAIL  the previous stage did not behave as the page "
                        + "says");
    }
}
