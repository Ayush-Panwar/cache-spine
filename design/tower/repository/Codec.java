//@file 16
package repository;

/** How a key or a value becomes text for the log, and comes back. */
public interface Codec<T> {
    String encode(T value);

    T decode(String text);

    Codec<String> STRING = new Codec<>() {
        public String encode(String value) {
            return value;
        }

        public String decode(String text) {
            return text;
        }
    };
}
