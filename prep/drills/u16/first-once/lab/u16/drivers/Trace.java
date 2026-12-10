import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Nine visits to the reference answer, one frame a visit, read from the object
 * itself after each: waiting() is the list, and whoever has visited and is not in
 * it has come back. Writes lab/u16/runs/trace.json (the frames) and prints the same
 * visits as text, which run-all.sh writes to lab/u16/runs/trace.txt.
 */
public class Trace {
    public static void main(String[] args) throws IOException {
        String[] visits = {"ann", "bob", "cy", "bob", "ann", "dee", "bob", "cy",
            "eve"};
        FirstOnce reference = new FirstOnce();
        Set<String> seen = new LinkedHashSet<>();
        List<String> frames = new ArrayList<>();
        List<String> before = List.of();
        int left = 0;
        for (String user : visits) {
            reference.visit(user);
            seen.add(user);
            List<String> waiting = reference.waiting();
            List<String> back = new ArrayList<>(seen);
            back.removeAll(waiting);
            String first = reference.firstOnce();
            String what;
            if (waiting.contains(user)) {
                what = user + " is new: joins at the back";
            } else if (before.contains(user)) {
                what = user + " came back: taken out of the list";
                left++;
            } else {
                what = user + " had already come back: nothing moves";
            }
            StringBuilder cells = new StringBuilder();
            for (String w : waiting) {
                if (cells.length() > 0) cells.append(", ");
                String note = w.equals(first) ? "first"
                        : w.equals(user) ? "new" : "";
                cells.append("{\"key\": \"").append(w)
                        .append("\", \"value\": \"\", \"note\": \"").append(note)
                        .append("\"}");
            }
            StringBuilder index = new StringBuilder();
            for (String b : back) {
                if (index.length() > 0) index.append(", ");
                index.append('"').append(b).append('"');
            }
            frames.add("  {\"op\": \"visit " + user + "\", \"result\": \"" + what
                    + "; firstOnce() is " + first + "\", \"list\": [" + cells
                    + "], \"index\": [" + index + "]}");
            System.out.println("visit " + pad(user) + " waiting " + pad(waiting)
                    + " came back " + pad(back) + " first: " + first);
            before = waiting;
        }
        String json = "{\n \"by\": \"lab/u16/drivers/Trace.java\",\n"
                + " \"ends\": false,\n \"indexLabel\": \"came back\",\n"
                + " \"legend\": \"Each box is a user who has visited exactly once,"
                + " the earliest on the left. 'first' marks the answer to"
                + " firstOnce(). Under the boxes are the users who came back: they"
                + " are out of the list for good.\",\n \"frames\": [\n"
                + String.join(",\n", frames) + "\n ]\n}\n";
        Files.writeString(Path.of("lab/u16/runs/trace.json"), json);
        boolean ok = left == 3 && reference.waiting().equals(List.of("dee", "eve"));
        System.out.println(ok
                ? "VERDICT: PASS  " + visits.length + " visits, " + left
                        + " users taken out of the list, "
                        + reference.waiting().size() + " still waiting"
                : "VERDICT: FAIL  the trace did not end as the page says");
    }

    private static String pad(Object o) {
        return String.format("%-18s", o);
    }
}
