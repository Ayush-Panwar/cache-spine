//@file 15
package models;

/** A change that knows how to take itself back. */
public interface Command {
    void execute();

    void undo();
}
