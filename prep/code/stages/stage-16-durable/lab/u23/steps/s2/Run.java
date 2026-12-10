package lab.u23.steps.s2;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import lab.u23.steps.Lab;
import models.Write;
import repository.Codec;

/**
 * Step 2: the journal on its own, before the cache knows about it. Four changes are
 * written, a second process reads them back, and then a value with a space in it is
 * written.
 */
public class Run {
    public static void main(String[] args) {
        Path dir = Lab.dir("s2");
        Journal<String, String> first = new Journal<>(dir, Codec.STRING, Codec.STRING);
        first.replay();
        first.set("a", "1", Write.NEVER);
        first.set("b", "2", Write.NEVER);
        first.set("t", "short", 10);
        first.delete("b");
        Lab.line("four changes, one line each, appended as each is made");
        Lab.show(dir);
        Lab.line("  the last field of a set is the tick it expires at; "
                + Write.NEVER + " is the largest long, and means never");

        Lab.line("a second process reads the file from the top");
        Journal<String, String> second = new Journal<>(dir, Codec.STRING, Codec.STRING);
        List<Map.Entry<String, Write<String>>> changes = second.replay();
        String once = Lab.fold(changes);
        Lab.line("  " + changes.size() + " changes, which come to " + once);

        Lab.line("a value with a space in it");
        second.set("g", "two words", Write.NEVER);
        Lab.show(dir);
        String failure = "";
        Journal<String, String> third = new Journal<>(dir, Codec.STRING, Codec.STRING);
        try {
            third.replay();
        } catch (RuntimeException thrown) {
            failure = thrown.getClass().getSimpleName() + ": " + thrown.getMessage();
        }
        Lab.line("  a third process reads the file: " + (failure.isEmpty()
                ? "it reads it" : "it throws " + failure));
        first.close();
        second.close();
        third.close();
        Lab.done();
        System.out.println(changes.size() == 4 && once.equals("{a=1, t=short until tick 10}")
                && failure.startsWith("NumberFormatException")
                ? "VERDICT: PASS  4 changes read back; a value with a space stopped the "
                + "next start"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
