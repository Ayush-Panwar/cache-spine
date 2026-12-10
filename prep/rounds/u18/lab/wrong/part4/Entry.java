/** What the store holds for one key. A later part adds what it needs per key. */
final class Entry {
    final String value;
    final long expiresAt;                  // the first tick it cannot be read

    Entry(String value) {
        this.value = value;
        this.expiresAt = Long.MAX_VALUE;   // no time to live: it never expires
    }

    Entry(String value, long expiresAt) {
        this.value = value;
        this.expiresAt = expiresAt;
    }
}
