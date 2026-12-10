/**
 * The tab keeper of a browser: which pages stay in memory.
 *
 * Requirements
 *   1. open(url, page) keeps a page. visit(url) returns it, or null when the
 *      page is not in memory.
 *   2. It keeps at most `limit` pages. Opening a new url when it is full first
 *      drops the tab that was not looked at for longest.
 *   3. A visit, and an open of a url already kept, both count as a look. Such an
 *      open replaces the page and drops nobody.
 *   4. open and visit are O(1): neither walks the tabs.
 *   5. A limit below 1, a null url and a null page are refused, and a refused
 *      call changes nothing.
 *   6. count() is how many pages are kept. urls() lists them, the next one to be
 *      dropped first.
 *
 * Out of scope: more than one thread (said: one lock inside the cache); pages
 * that expire; a limit in bytes; more than one device.
 *
 * Ledger: each class and its job.
 *   TabKeeper          the interviewer's words; every method is one cache call
 *   models/
 *     Node             one entry: key, value, its links in the order
 *     NodeList         the doubly linked list of nodes, one sentinel
 *   services/
 *     Cache            the map, the capacity, get and put
 */
public class Main {
    private static int shown;
    private static int held;

    public static void main(String[] args) {
        TabKeeper tabs = new TabKeeper(2);
        show("1 a page not in memory is null", tabs.visit("mail") == null);
        tabs.open("mail", "inbox");
        tabs.open("news", "front page");
        show("1 what was opened is what a visit returns",
                "inbox".equals(tabs.visit("mail")));
        tabs.open("shop", "basket");
        show("2 full: news was not looked at for longest, and left " + tabs.urls(),
                tabs.visit("news") == null && tabs.count() == 2);
        tabs.open("mail", "inbox (3)");
        show("3 an open of a kept url replaces the page and drops nobody "
                + tabs.urls(), tabs.count() == 2
                && "inbox (3)".equals(tabs.visit("mail")));
        show("6 urls() names the next to be dropped first " + tabs.urls(),
                tabs.urls().toString().equals("[shop, mail]"));
        boolean refused = false;
        try {
            new TabKeeper(0);
        } catch (IllegalArgumentException e) {
            refused = true;
        }
        show("5 a limit of 0 is refused", refused);
        refused = false;
        try {
            tabs.open(null, "page");
        } catch (IllegalArgumentException e) {
            refused = true;
        }
        show("5 a null url is refused, and nothing changed " + tabs.urls(),
                refused && tabs.count() == 2);
        System.out.println("  4 is not shown by a demo: it is the map and the "
                + "linked list, said aloud");
        System.out.println((held == shown ? "VERDICT: PASS  " : "VERDICT: FAIL  ")
                + held + " of " + shown + " lines of the audit hold");
    }

    private static void show(String line, boolean holds) {
        shown++;
        if (holds) held++;
        System.out.println((holds ? "  ok   " : "  NO   ") + line);
    }
}
