/** One change a caller made: the key, what it held before, what it held after. */
final class Change {
    final String key;
    final Entry before;                    // null: the key was not there
    final Entry after;                     // null: the change was a delete

    Change(String key, Entry before, Entry after) {
        this.key = key;
        this.before = before;
        this.after = after;
    }
}
