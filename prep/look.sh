#!/usr/bin/env bash
# Looks at every page the way a person would, and says what it saw.
#
#   bash prep/look.sh
#
# Four of the rulings in CORRECTIONS.md are about things that only exist once a browser
# has laid the page out. A checker reading HTML cannot see them, which is why one of
# them shipped and was caught by eye. This drives the real browser instead: every page,
# three widths, both themes, the unit list shown and folded.
#
# It stays local. The pages are served from the loopback viewer on 127.0.0.1:8732, whose root
# is D:/LLD-trial (so links into ../../cache3 work), and the
# browser talks to nothing else.
set -u
cd "$(dirname "$0")/.." || exit 1
# One page build at a time: several units may be built at once (prep/chain-par.js). The lock is
# a directory; it is waited on for two minutes at most, then the build goes on and says so.
LOCKDIR="$(pwd)/prep/.page-lock"
for _ in $(seq 1 120); do mkdir "$LOCKDIR" 2>/dev/null && { LOCKED=1; break; }; [ "${SAID:-}" ] || { echo "  (waiting for another unit's page build to finish)"; SAID=1; }; sleep 1; done
[ "${LOCKED:-}" ] || echo "  WARN lock: waited two minutes for another page build; going on without the lock"
trap '[ "${LOCKED:-}" ] && rmdir "$LOCKDIR" 2>/dev/null' EXIT

CHROME=""
for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" \
         "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" \
         "${LOCALAPPDATA:-}/Google/Chrome/Application/chrome.exe"; do
  [ -f "$c" ] && CHROME="$c" && break
done
if [ -z "$CHROME" ]; then
  echo "no Chrome found — this check needs one, and nothing downloads it for you"
  exit 0
fi

node prep/build/out/serve.js > /dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; [ "${LOCKED:-}" ] && rmdir "$LOCKDIR" 2>/dev/null' EXIT
# wait for the port rather than sleeping a guess
for _ in $(seq 1 50); do
  if node -e 'require("net").connect(8732,"127.0.0.1").on("connect",()=>process.exit(0)).on("error",()=>process.exit(1))' 2>/dev/null; then break; fi
done

# Every page that exists, not a list someone has to remember to extend.
PAGES=$(ls prep/*.html 2>/dev/null | sed 's|prep/||; s|\.html$||' | paste -sd, -)
if [ -z "$PAGES" ]; then
  echo "no pages built yet — run prep/unit.sh first"
  exit 0
fi
echo "looking at: $PAGES"

PROFILE="${TEMP:-/tmp}/look-chrome"
rm -rf "$PROFILE"
OUT=$("$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
  --virtual-time-budget=120000 --user-data-dir="$PROFILE" \
  --dump-dom "http://127.0.0.1:8732/cache-spine/prep/build/out/look.html?pages=$PAGES" 2>/dev/null)

BODY=$(printf '%s' "$OUT" | sed -n 's/.*<pre id="out">\(.*\)<\/pre>.*/\1/p')
if [ -z "$BODY" ]; then
  # the dump is multi-line; pull it the slow way
  BODY=$(printf '%s' "$OUT" | tr '\n' '\001' \
    | sed -n 's/.*<pre id="out">\(.*\)<\/pre>.*/\1/p' | tr '\001' '\n')
fi

if [ -z "$BODY" ]; then
  echo "WARN look: the browser returned nothing readable — report this"
  exit 0
fi
# Every other check leaves a file that can be read again; this one used to print to
# the terminal and vanish. Once it is recorded, the previous one is a free regression
# check: anything that appears between two units appeared because of that unit.
OUTDIR=prep/build/out
NEW="$OUTDIR/look.txt"
PREV="$OUTDIR/look-previous.txt"
[ -f "$NEW" ] && cp "$NEW" "$PREV"
{
  echo "looked at $PAGES"
  echo "run at $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo
  printf '%s\n' "$BODY" | sed 's/&amp;/\&/g; s/&lt;/</g; s/&gt;/>/g; s/&quot;/"/g'
} > "$NEW"
# What is BROKEN, and what changed since last time. The "worth a look" list is thirty-odd
# lines that do not change between units, and it is in the file for when it is wanted.
awk '/^WORTH A LOOK/{hide=1} /^LOOKED AT/{hide=0} !hide' "$NEW"
echo "  the full list, this one included, is in prep/build/out/look.txt"

if [ -f "$PREV" ]; then
  # the count and the run time change every time and say nothing; the findings do
  changed=$(diff "$PREV" "$NEW" 2>/dev/null \
    | grep -E '^[<>] ' \
    | grep -vE '^[<>] (run at|looked at|LOOKED AT|\s*\()' || true)
  echo
  if [ -n "$changed" ]; then
    echo "SINCE THE LAST LOOK  (> is new, < is gone):"
    printf '%s\n' "$changed" | sed 's/^/  /'
  else
    echo "nothing changed since the last look"
  fi
fi
# WARNINGS ONLY (ruling 2026-10-02): say if something is broken, never fail.
printf '%s' "$BODY" | grep -q '; 0 broken' || echo "WARN look: the browser found something BROKEN (see above) — fix it or report it"
exit 0
