package lab.u21.drivers;

import java.util.ArrayList;
import java.util.List;
import lab.u21.steps.Out;
import lab.u21.wrong.UndoLogSession;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * One script against the undo-log session and against the stage's session: ann
 * opens a transaction and SETs x; bob reads x, then SETs x himself; ann rolls
 * back. What bob read, what the listener was told, and what x holds at the end.
 */
public final class WrongRun {
    public static void main(String[] args) {
        List<String> heardWrong = new ArrayList<>();
        Cache<String, String> a = new CacheBuilder<String, String>()
                .listener(event -> heardWrong.add(event.toString())).build();
        a.put("x", "1");
        UndoLogSession<String, String> annWrong = new UndoLogSession<>(a);
        annWrong.begin();
        annWrong.set("x", "2");
        String readWrong = a.get("x");
        String toldWrong = heardWrong.toString();
        a.put("x", "5");
        annWrong.rollback();
        String endWrong = a.get("x");

        List<String> heard = new ArrayList<>();
        Cache<String, String> b = new CacheBuilder<String, String>()
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> bob = new Session<>(b);
        bob.set("x", "1");
        Session<String, String> ann = new Session<>(b);
        ann.begin();
        ann.set("x", "2");
        String read = bob.get("x");
        String told = heard.toString();
        bob.set("x", "5");
        ann.rollback();
        String end = bob.get("x");

        Out.line("x = 1. ann: BEGIN, SET x 2. bob reads x, then SETs x 5. ann: "
                + "ROLLBACK");
        Out.line(String.format("  %-34s %-22s %s", "", "undo log", "layers"));
        Out.line(String.format("  %-34s %-22s %s", "bob reads x, ann still open",
                readWrong, read));
        Out.line(String.format("  %-34s %-22s %s", "the listener, ann still open",
                toldWrong, told));
        Out.line(String.format("  %-34s %-22s %s", "x after ann's ROLLBACK",
                endWrong, end));
        Out.line("  all the undo-log listener heard: " + heardWrong);
        Out.line("  all the layers listener heard:   " + heard);
        boolean shown = readWrong.equals("2") && read.equals("1")
                && toldWrong.equals("[REPLACED x=1]") && told.equals("[]")
                && endWrong.equals("1") && end.equals("5")
                && heardWrong.size() == 3 && heard.size() == 1;
        Out.line(shown
                ? "VERDICT: PASS  the undo log showed an uncommitted 2, told "
                        + "the listener, and erased bob's 5"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
