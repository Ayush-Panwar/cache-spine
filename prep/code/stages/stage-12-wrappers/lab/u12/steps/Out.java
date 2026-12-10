package lab.u12.steps;

/**
 * Prints one line of a recording, folded at 92 columns so that a page can show it
 * without scrolling sideways. A folded line continues under itself, four spaces
 * further in than it began. A VERDICT line is never folded: it is written short.
 */
public final class Out {
    private static final int WIDTH = 92;

    private Out() {
    }

    public static void line(String text) {
        int lead = 0;
        while (lead < text.length() && text.charAt(lead) == ' ') lead++;
        String indent = " ".repeat(lead + 4);
        while (text.length() > WIDTH && !text.startsWith("VERDICT")) {
            int cut = text.lastIndexOf(' ', WIDTH);
            if (cut <= indent.length()) cut = WIDTH;
            System.out.println(text.substring(0, cut));
            text = indent + text.substring(cut).trim();
        }
        System.out.println(text);
    }
}
