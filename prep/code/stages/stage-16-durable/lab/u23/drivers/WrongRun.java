package lab.u23.drivers;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lab.u23.steps.Lab;
import lab.u23.wrong.InPlaceJournal;
import models.Write;
import repository.Codec;
import repository.Journal;

/**
 * The snapshot written straight onto the old one (wrong/InPlaceJournal.java) beside
 * the stage's, which writes it next to the old one and renames it. Both are driven
 * the same way: three sets, a snapshot, one more set, and then a second snapshot
 * during which the process dies after two of its four entries.
 */
public class WrongRun {
    /** The process "dies" when it comes to encode this value a second time. */
    private static final class Dying implements Codec<String> {
        boolean armed;

        public String encode(String value) {
            if (armed && value.equals("3")) {
                throw new IllegalStateException("the process dies here");
            }
            return value;
        }

        public String decode(String text) {
            return text;
        }
    }

    public static void main(String[] args) {
        Lab.line("the wrong version: the snapshot is written onto the old snapshot");
        Path wrongDir = Lab.dir("wrong");
        Dying dying = new Dying();
        InPlaceJournal<String, String> wrong = new InPlaceJournal<>(wrongDir,
                Codec.STRING, dying);
        wrong.replay();
        List<Map.Entry<String, Write<String>>> live = new ArrayList<>();
        for (String[] set : new String[][] {{"a", "1"}, {"b", "2"}, {"c", "3"}}) {
            wrong.set(set[0], set[1], Write.NEVER);
            live.add(Map.entry(set[0], new Write<>(set[1], Write.NEVER)));
        }
        wrong.snapshot(live);
        wrong.set("d", "4", Write.NEVER);
        live.add(Map.entry("d", new Write<>("4", Write.NEVER)));
        Lab.line("  three sets, a snapshot, one more set. On disk: "
                + Lab.files(wrongDir));
        dying.armed = true;
        try {
            wrong.snapshot(live);
        } catch (IllegalStateException dead) {
            Lab.line("  a second snapshot of 4 entries, and " + dead.getMessage()
                    + ", after 2 of them. On disk: " + Lab.files(wrongDir));
        }
        dying.armed = false;
        InPlaceJournal<String, String> wrongAgain = new InPlaceJournal<>(wrongDir,
                Codec.STRING, Codec.STRING);
        String wrongBack = Lab.fold(wrongAgain.replay());
        Lab.line("  the next start rebuilds " + wrongBack + ", and reports nothing");

        Lab.line("the stage's version: written beside the old snapshot, then renamed");
        Path dir = Lab.dir("right");
        Journal<String, String> right = new Journal<>(dir, Codec.STRING, dying);
        right.replay();
        for (String[] set : new String[][] {{"a", "1"}, {"b", "2"}, {"c", "3"}}) {
            right.set(set[0], set[1], Write.NEVER);
        }
        right.snapshot(live.subList(0, 3));
        right.set("d", "4", Write.NEVER);
        Lab.line("  three sets, a snapshot, one more set. On disk: " + Lab.files(dir));
        dying.armed = true;
        try {
            right.snapshot(live);
        } catch (IllegalStateException dead) {
            Lab.line("  a second snapshot of 4 entries, and " + dead.getMessage()
                    + ", after 2 of them. On disk: " + Lab.files(dir));
        }
        Journal<String, String> rightAgain = new Journal<>(dir, Codec.STRING,
                Codec.STRING);
        String rightBack = Lab.fold(rightAgain.replay());
        Lab.line("  the next start rebuilds " + rightBack);
        wrong.close();
        wrongAgain.close();
        right.close();
        rightAgain.close();
        Lab.done();
        System.out.println(wrongBack.equals("{a=1, b=2}")
                && rightBack.equals("{a=1, b=2, c=3, d=4}")
                ? "VERDICT: PASS  a snapshot that died half way: in place, 2 of 4 "
                + "entries left; renamed, 4 of 4"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
