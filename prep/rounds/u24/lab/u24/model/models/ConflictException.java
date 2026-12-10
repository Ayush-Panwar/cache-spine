package models;

/** A COMMIT refused: a key this transaction saw was written by someone else. */
public final class ConflictException extends RuntimeException {
    public ConflictException(String key) {
        super("conflict on " + key + ": it changed after this transaction saw it");
    }
}
