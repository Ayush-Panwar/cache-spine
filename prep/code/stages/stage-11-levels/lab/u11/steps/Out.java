package lab.u11.steps;

/**
 * Prints for the lab's programs. A line longer than the page's code column is
 * continued on the next line, broken at a space and indented, so a recording is
 * read without scrolling sideways. Nothing is cut.
 */
public final class Out {
    private static final int WIDTH = 94;

    private Out() {
    }

    /** The continuation is indented six columns further than the line itself. */
    public static void line(String text) {
        int lead = 0;
        while (lead < text.length() && text.charAt(lead) == ' ') lead++;
        line(text, lead + 6);
    }

    public static void line(int indent, String text) {
        line(text, indent);
    }

    public static void line(String text, int indent) {
        String rest = text;
        while (rest.length() > WIDTH) {
            int cut = rest.lastIndexOf(' ', WIDTH);
            if (cut <= indent) break;
            System.out.println(rest.substring(0, cut));
            rest = " ".repeat(indent) + rest.substring(cut + 1);
        }
        System.out.println(rest);
    }
}
