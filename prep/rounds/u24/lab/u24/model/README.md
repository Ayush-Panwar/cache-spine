# Mini Redis: an in-memory key-value store with transactions

## Run it

    javac -d out $(find . -name '*.java')
    java -cp out Main              the demo: one result per requirement, then a verdict
    java -cp out Main data         the command line, storing under ./data
    java -cp out StoreTest         the tests

Commands, one per line: `SET key value [seconds]`, `GET key`, `DEL key`, `BEGIN`,
`COMMIT`, `ROLLBACK`, `SAVE`, `FIND value`, `QUIT`. Replies: `OK`, the value or
`(nil)`, `1` or `0`, or a line starting `ERR`.

## What is built

| requirement | where |
|---|---|
| SET, GET, DEL in O(1) | `KeyValueStore`: a hash map of immutable entries |
| expiry, lazy and active | `KeyValueStore.live`, `purge`; `ExpiryHeap` |
| transactions per session | `Session`: a stack of `WriteLayer`; `KeyValueStore.applyAll` |
| concurrent clients | one read-write lock inside `KeyValueStore`; first commit wins |
| durability | `Journal`: one checksummed line per commit, a snapshot on SAVE |
| stretch: nested transactions | built: an inner COMMIT merges into its parent |
| stretch: keys by value | built: `FIND`, an index kept at the one way in and out |

## Decisions

- A read-write lock, because nothing here keeps an order of use: a GET changes
  nothing. With a capacity and LRU every read would be a write, and it would be
  one plain lock.
- A transaction holds no lock while it is open. COMMIT checks the version of
  every key it saw, and applies all of its writes in one hold of the write lock.
- A commit is one line of the log, written before the map changes. A torn last
  line fails its checksum and is cut off at restart.
- A deadline is absolute from the SET. The log stores the deadline, never the
  seconds, so replaying it twice gives the same store.

## What is weak

- The log line is written under the write lock: disk time is lock time.
- It is handed to the operating system, not forced to the disk. A power cut can
  lose the last commits; a killed process cannot.
- A refused COMMIT throws the whole transaction away; the client must retry.
- SAVE makes writers wait for the whole snapshot.
- Values cannot hold spaces.

## Next, in this order

fsync with group commit; a snapshot taken on a background thread from a copy;
length-prefixed values; a socket in front of `CommandLoop`.
