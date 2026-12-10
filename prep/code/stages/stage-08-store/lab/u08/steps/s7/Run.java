package lab.u08.steps.s7;

import java.util.ArrayList;
import java.util.List;
import repository.MapStore;
import repository.Store;

/**
 * Step 7. A write the store refuses leaves the queue, is counted, takes its
 * entry out of the cache through the one way out, and the caller is told. The
 * refusal of step 6 is run again.
 */
public final class Run {
    public static void main(String[] args) {
        MapStore<String, String> behind = new MapStore<>();
        Store<String, String> refusesA = new Store<>() {
            public String read(String key) {
                return behind.read(key);
            }

            public void write(String key, String value) throws Exception {
                if (key.equals("a")) throw new java.io.IOException("disk full");
                behind.write(key, value);
            }

            public void delete(String key) {
                behind.delete(key);
            }
        };
        List<String> heard = new ArrayList<>();
        Cache<String, String> strict = new CacheBuilder<String, String>()
                .capacity(4).store(refusesA)
                .listener(event -> heard.add(event.toString())).build();
        System.out.println("the store refuses the write of a");
        String first = attempt(() -> strict.put("a", "1"));
        System.out.println("  put a: " + first);
        System.out.println("  keys " + strict.keys() + "   get a -> "
                + strict.get("a") + "   told " + heard);
        String second = attempt(() -> strict.put("b", "2"));
        System.out.println("  put b: " + second);
        System.out.println("  keys " + strict.keys() + "   store "
                + behind.rows() + "   waiting: " + strict.audit().queued
                + "   storeFailures " + strict.stats().storeFailures);

        System.out.println("write-behind: the refusal arrives later, at the "
                + "flush");
        heard.clear();
        Cache<String, String> later = new CacheBuilder<String, String>()
                .capacity(4).store(refusesA).writeBehind(100)
                .listener(event -> heard.add(event.toString())).build();
        String put = attempt(() -> later.put("a", "1"));
        System.out.println("  put a: " + put + "   get a -> " + later.get("a")
                + "   the cache answers from what it holds");
        String flush = attempt(later::flush);
        System.out.println("  flush: " + flush);
        System.out.println("  keys " + later.keys() + "   told " + heard);

        boolean shown = first.contains("refused a") && second.equals("returned")
                && strict.keys().equals(List.of("b"))
                && behind.rows().size() == 1 && strict.audit().queued == 0
                && strict.stats().storeFailures == 1 && put.equals("returned")
                && flush.contains("refused a") && later.keys().isEmpty()
                && heard.size() == 1;
        System.out.println(shown
                ? "VERDICT: PASS  the refused entry left, told once; b reached "
                        + "the store; storeFailures "
                        + strict.stats().storeFailures
                : "VERDICT: FAIL  the run did not show what the page says");
    }

    private static String attempt(Runnable write) {
        try {
            write.run();
            return "returned";
        } catch (IllegalStateException refused) {
            return "threw: " + refused.getMessage();
        }
    }
}
