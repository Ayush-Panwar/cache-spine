import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheManager;
import services.TenantCaches;

/**
 * The checks of the fifteen-minute rep: a capacity per tenant, through the manager.
 * services.TenantCaches is the class you add:
 *
 *   new TenantCaches(CacheManager manager, int defaultCapacity)
 *   void capacity(String tenant, int capacity)
 *   Cache<String, String> of(String tenant)
 */
public class Absorb {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    public static void main(String[] args) {
        try {
            run();
        } catch (RuntimeException e) {
            failed++;
            System.out.println("FAIL  a check threw " + e);
        }
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " of " + passed + " checks"
                : "VERDICT: FAIL  " + failed + " of " + (passed + failed)
                        + " checks failed");
    }

    private static void run() {
        CacheManager manager = new CacheManager();
        TenantCaches tenants = new TenantCaches(manager, 3);
        tenants.capacity("acme", 2);
        tenants.capacity("globex", 5);
        Cache<String, String> acme = tenants.of("acme");
        Cache<String, String> globex = tenants.of("globex");
        for (int i = 0; i < 5; i++) globex.put("g" + i, "v");
        for (int i = 0; i < 50; i++) acme.put("a" + i, "v");
        check("1  a tenant holds at most its own capacity",
                acme.size() == 2 && acme.audit().capacity == 2,
                "size " + acme.size());
        check("2  fifty puts by one tenant evict nothing of another's",
                globex.size() == 5 && globex.stats().left() == 0,
                "size " + globex.size() + ", left " + globex.stats().left());
        check("3  the same tenant twice is the same cache, registered under the "
                + "tenant's name", tenants.of("acme") == acme
                        && manager.names().toString().equals("[acme, globex]"),
                "names " + manager.names());

        Cache<String, String> other = tenants.of("initech");
        check("4  a tenant with no capacity set gets the default",
                other.audit().capacity == 3, "capacity " + other.audit().capacity);

        String got;
        try {
            tenants.capacity("hooli", 0);
            got = "accepted";
        } catch (IllegalArgumentException refused) {
            got = "refused";
        }
        check("5  a capacity below one is refused, and the tenant then gets the "
                + "default", got.equals("refused")
                        && tenants.of("hooli").audit().capacity == 3,
                got + ", capacity " + tenants.of("hooli").audit().capacity);

        try {
            tenants.capacity("acme", 9);
            got = "accepted";
        } catch (IllegalStateException refused) {
            got = "refused";
        }
        check("6  a capacity for a tenant whose cache exists is refused; the cache "
                + "keeps its own", got.equals("refused")
                        && tenants.of("acme").audit().capacity == 2,
                got + ", capacity " + tenants.of("acme").audit().capacity);

        TenantCaches many = new TenantCaches(new CacheManager(), 1);
        List<Integer> wrong = new ArrayList<>();
        for (int i = 1; i <= 40; i++) many.capacity("t" + i, i);
        for (int i = 1; i <= 40; i++) {
            if (many.of("t" + i).audit().capacity != i) wrong.add(i);
        }
        check("7  forty tenants, forty capacities, each cache has its own",
                wrong.isEmpty(), "wrong for " + wrong);
    }
}
