//@file 8
import java.util.ArrayList;
import java.util.List;
import repository.MapStore;
import repository.Store;
import services.Cache;
import services.CacheBuilder;

/**
 * A store behind the cache: read on a miss, written through or written behind, and
 * what a failure leaves.
 */
public class StoreMain {
    public static void main(String[] args) {
        System.out.println("write-through: the store has the value before the put "
                + "returns");
        MapStore<String, String> store = new MapStore<>();
        store.write("old", "from the store");
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .store(store).build();
        cache.put("a", "1");
        System.out.println("  put a=1               store " + store.rows());
        System.out.println("  get old -> " + cache.get("old")
                + "   read through on the miss; store reads: " + store.reads.get());
        cache.get("old");
        System.out.println("  get old again         store reads: "
                + store.reads.get() + "   a hit does not touch the store");
        cache.remove("a");
        System.out.println("  remove a              store " + store.rows());

        System.out.println("invalidate drops it from the cache only");
        cache.invalidate("old");
        System.out.println("  invalidate old        cache " + cache.keys()
                + ", store " + store.rows() + ", get old -> " + cache.get("old"));

        System.out.println("write-behind, 3 at a time");
        MapStore<String, String> slow = new MapStore<>();
        Cache<String, String> behind = new CacheBuilder<String, String>()
                .capacity(10).store(slow).writeBehind(3).build();
        behind.put("a", "1");
        behind.put("b", "2");
        System.out.println("  put a, put b          store " + slow.rows()
                + "   waiting: " + behind.audit().queued);
        behind.put("c", "3");
        System.out.println("  put c                 store " + slow.rows()
                + "   the third write flushed the queue");
        behind.put("a", "10");
        behind.flush();
        System.out.println("  put a=10, flush       store " + slow.rows());

        System.out.println("an entry evicted before its write reached the store");
        MapStore<String, String> small = new MapStore<>();
        Cache<String, String> tight = new CacheBuilder<String, String>().capacity(1)
                .store(small).writeBehind(100).build();
        tight.put("a", "1");
        System.out.println("  put a                 store " + small.rows()
                + "   waiting: " + tight.audit().queued);
        tight.put("b", "2");
        System.out.println("  put b evicts a        store " + small.rows()
                + "   the exit forced the flush");
        System.out.println("  get a -> " + tight.get("a")
                + "   read back from the store");

        System.out.println("the store refuses a write");
        List<String> heard = new ArrayList<>();
        Store<String, String> broken = new Store<>() {
            public String read(String key) {
                return null;
            }

            public void write(String key, String value) throws Exception {
                throw new java.io.IOException("disk full");
            }

            public void delete(String key) {
            }
        };
        Cache<String, String> strict = new CacheBuilder<String, String>()
                .capacity(2)
                .store(broken)
                .listener(event -> heard.add(event.toString()))
                .build();
        try {
            strict.put("a", "1");
        } catch (IllegalStateException refused) {
            System.out.println("  put a threw: " + refused.getMessage() + " ("
                    + refused.getCause().getMessage() + ")");
        }
        System.out.println("  the cache holds " + strict.keys()
                + "   it does not keep what the store refused: " + heard);

        System.out.println("no store: nothing is queued");
        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "1");
        System.out.println("  waiting: " + plain.audit().queued);
    }
}
