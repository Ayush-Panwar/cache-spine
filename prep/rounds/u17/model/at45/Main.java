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
 *   7. new TabKeeper(limit, "LFU") drops the tab looked at least often; among
 *      equals, the one not looked at for longest. A tab starts at one look, and
 *      a dropped tab's count is forgotten.
 *   8. new TabKeeper(limit, "LRU") and new TabKeeper(limit) are requirements 1
 *      to 6 unchanged. A rule name nobody knows is refused.
 *
 * Out of scope: more than one thread (said: one lock inside the cache); pages
 * that expire; a limit in bytes; more than one device; counts that fade.
 *
 * Ledger: each class and its job; (twist) marks what minute thirty added.
 *   TabKeeper          the interviewer's words; every method is one cache call
 *   models/
 *     Node             one entry: key, value, its links, its use count (twist)
 *     NodeList         the doubly linked list of nodes, one sentinel
 *   services/
 *     Cache            the map, the capacity, get and put; asks the rule
 *   strategies/        (twist)
 *     EvictionPolicy   the rule: told of each insert, use and removal
 *     LruPolicy        one list; a used node moves to the hot end
 *     LfuPolicy        one list per use count; the lowest count leaves first
 *     Policies         a rule by its name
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

        TabKeeper often = new TabKeeper(2, "LFU");
        often.open("mail", "inbox");
        often.visit("mail");
        often.visit("mail");
        often.open("news", "front page");
        often.open("shop", "basket");
        show("7 LFU: mail was looked at 3 times, news once; news left "
                + often.urls(), often.visit("news") == null
                && "inbox".equals(often.visit("mail")));
        TabKeeper recent = new TabKeeper(2, "LRU");
        recent.open("mail", "inbox");
        recent.visit("mail");
        recent.visit("mail");
        recent.open("news", "front page");
        recent.open("shop", "basket");
        show("8 LRU, the same calls: mail was looked at longest ago; mail left "
                + recent.urls(), recent.visit("mail") == null);
        refused = false;
        try {
            new TabKeeper(2, "NEWEST");
        } catch (IllegalArgumentException e) {
            refused = true;
        }
        show("8 a rule name nobody knows is refused", refused);
        System.out.println((held == shown ? "VERDICT: PASS  " : "VERDICT: FAIL  ")
                + held + " of " + shown + " lines of the audit hold");
    }

    private static void show(String line, boolean holds) {
        shown++;
        if (holds) held++;
        System.out.println((holds ? "  ok   " : "  NO   ") + line);
    }
}
