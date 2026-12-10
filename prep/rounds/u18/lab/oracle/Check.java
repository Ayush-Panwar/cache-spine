import java.util.Objects;

/** Counts the requirement lines that hold and the ones that do not, and prints each. */
final class Check {
    int passed;
    int failed;

    /** One requirement line. It returns null when the line holds, or what it got. */
    interface Body {
        String run() throws Exception;
    }

    void line(String name, Body body) {
        String got;
        try {
            got = body.run();
        } catch (Throwable t) {
            got = "it threw " + t;
        }
        if (got == null) passed++;
        else failed++;
        System.out.println((got == null ? "ok    " : "FAIL  ") + name
                + (got == null ? "" : "\n        -> " + got.replace("\n", "\n           ")));
    }

    /** null when the two are equal; otherwise a sentence saying what differed. */
    static String same(String what, Object want, Object got) {
        return Objects.equals(want, got) ? null
                : what + " was " + got + "\nexpected " + want;
    }

    /** The first complaint of several, or null when there is none. */
    static String first(String... complaints) {
        for (String c : complaints) if (c != null) return c;
        return null;
    }

    /** null when the body throws IllegalArgumentException; otherwise a complaint. */
    static String refused(String what, Runnable body) {
        try {
            body.run();
        } catch (IllegalArgumentException e) {
            return null;
        } catch (RuntimeException e) {
            return what + " threw " + e + ", expected IllegalArgumentException";
        }
        return what + " was accepted, expected IllegalArgumentException";
    }
}
