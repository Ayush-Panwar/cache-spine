/** One change a caller made: the key, the value before, the value after. */
final class Change {
    final String key;
    final String before;                   // null: the key was not there
    final String after;                    // null: the change was a delete

    Change(String key, String before, String after) {
        this.key = key;
        this.before = before;
        this.after = after;
    }
}
