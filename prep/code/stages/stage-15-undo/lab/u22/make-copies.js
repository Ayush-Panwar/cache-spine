'use strict';
// Makes the step files of unit twenty-two's lab. Run once by the unit's session:
//
//   node lab/u22/make-copies.js        (from the stage root)
//
// steps/s1 is unit twenty-one's stage as it stands, taken from the fixed destination
// (design/stages/stage-14-transact): Cache, CacheBuilder, Session, CommandLoop and
// Write, with the package line changed and nothing else. run-all.sh checks that.
// Each later step's Session is the step before with one change, written here as a
// replacement of named text, so a step can never drift from the one it grew out of.
// A replacement whose text is not found stops the script.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const prev = path.resolve(root, '..', '..', '..', '..', 'design', 'stages',
  'stage-14-transact');
const steps = path.join(__dirname, 'steps');

const read = file => fs.readFileSync(file, 'utf8').replace(/\r/g, '');
const write = (step, name, text) => {
  fs.mkdirSync(path.join(steps, step), { recursive: true });
  fs.writeFileSync(path.join(steps, step, name), text);
};
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error('not found: ' + from);
  return text.replace(from, to);
};

// ---- step 1: unit twenty-one's files
for (const [dir, name] of [['services', 'Cache'], ['services', 'CacheBuilder'],
  ['services', 'Session'], ['services', 'CommandLoop'], ['models', 'Write']]) {
  write('s1', name + '.java', swap(read(path.join(prev, dir, name + '.java')),
    'package ' + dir + ';', 'package lab.u22.steps.s1;'));
}

const APPLY1 = `    private void apply(WriteLayer<K, V> set) {
        cache.applyAll(set);
    }
`;

// ---- step 2: keep what the last change overwrote
let s = read(path.join(steps, 's1', 'Session.java'));
s = swap(s, 'package lab.u22.steps.s1;', 'package lab.u22.steps.s2;');
s = swap(s, 'import java.util.Set;\n', 'import java.util.Set;\nimport lab.u22.steps.s1.Cache;\n');
s = swap(s, `    private final Deque<WriteLayer<K, V>> layers = new ArrayDeque<>();
`, `    private final Deque<WriteLayer<K, V>> layers = new ArrayDeque<>();
    // what this session's last change overwrote
    private WriteLayer<K, V> last;
`);
const APPLY2 = `    private void apply(WriteLayer<K, V> set) {
        last = cache.applyAll(set);
    }

    /** Take back this session's last change. */
    public boolean undo() {
        if (last == null) return false;
        cache.applyAll(last);
        last = null;
        return true;
    }
`;
s = swap(s, APPLY1, APPLY2);
write('s2', 'Session.java', s);

// ---- step 3: a pile of them
s = swap(s, 'package lab.u22.steps.s2;', 'package lab.u22.steps.s3;');
s = swap(s, `    // what this session's last change overwrote
    private WriteLayer<K, V> last;
`, `    // what each of this session's changes overwrote, newest on top
    private final Deque<WriteLayer<K, V>> done = new ArrayDeque<>();
`);
const APPLY3 = `    private void apply(WriteLayer<K, V> set) {
        done.push(cache.applyAll(set));
    }

    /** Take back this session's last change. A refused undo stays on the pile. */
    public boolean undo() {
        if (done.isEmpty()) return false;
        cache.applyAll(done.peek());
        done.pop();
        return true;
    }
`;
s = swap(s, APPLY2, APPLY3);
write('s3', 'Session.java', s);

// ---- step 4: the same session on this stage's cache
s = swap(s, 'package lab.u22.steps.s3;', 'package lab.u22.steps.s4;');
s = swap(s, 'import lab.u22.steps.s1.Cache;\n', '');
s = swap(s, 'import models.WriteLayer;\n', 'import models.WriteLayer;\nimport services.Cache;\n');
write('s4', 'Session.java', s);

// ---- step 5: a change is a pair that swaps, and there are two piles
let c = read(path.join(root, 'services', 'WriteCommand.java'));
c = swap(c, 'package services;', 'package lab.u22.steps.s5;');
c = swap(c, 'import models.Command;\nimport models.WriteLayer;\n',
  'import models.WriteLayer;\nimport services.Cache;\n');
c = swap(c, ' implements Command', '');
write('s5', 'WriteCommand.java', c);

s = swap(s, 'package lab.u22.steps.s4;', 'package lab.u22.steps.s5;');
s = swap(s, `    // what each of this session's changes overwrote, newest on top
    private final Deque<WriteLayer<K, V>> done = new ArrayDeque<>();
`, `    // this session's changes, newest on top; and the ones it took back
    private final Deque<WriteCommand<K, V>> done = new ArrayDeque<>();
    private final Deque<WriteCommand<K, V>> undone = new ArrayDeque<>();
`);
const APPLY5 = `    private void apply(WriteLayer<K, V> set) {
        WriteCommand<K, V> command = new WriteCommand<>(cache, set);
        command.execute();
        done.push(command);
    }

    /** Take back this session's last change. A refused undo stays on the pile. */
    public boolean undo() {
        if (done.isEmpty()) return false;
        done.peek().undo();
        undone.push(done.pop());
        return true;
    }

    /** Apply again the change that was last taken back. */
    public boolean redo() {
        if (undone.isEmpty()) return false;
        undone.peek().execute();
        done.push(undone.pop());
        return true;
    }
`;
s = swap(s, APPLY3, APPLY5);
write('s5', 'Session.java', s);

// ---- step 6: the piles move out into History, which holds Commands
s = swap(s, 'package lab.u22.steps.s5;', 'package lab.u22.steps.s6;');
s = swap(s, 'import models.Write;\n', 'import models.Command;\nimport models.Write;\n');
s = swap(s, 'import services.Cache;\n',
  'import services.Cache;\nimport services.History;\nimport services.WriteCommand;\n');
s = swap(s, `    // this session's changes, newest on top; and the ones it took back
    private final Deque<WriteCommand<K, V>> done = new ArrayDeque<>();
    private final Deque<WriteCommand<K, V>> undone = new ArrayDeque<>();
`, `    private final History history = new History();
`);
const APPLY6 = `    private void apply(WriteLayer<K, V> set) {
        Command command = new WriteCommand<>(cache, set);
        command.execute();
        history.did(command);
    }

    /** Take back this session's last change. */
    public boolean undo() {
        return history.undo();
    }

    public boolean redo() {
        return history.redo();
    }
`;
s = swap(s, APPLY5, APPLY6);
write('s6', 'Session.java', s);

console.log('step files written under ' + path.relative(root, steps));
