# The round of unit 17: what the interviewer says

Forty-five minutes. A blank folder: `prep/rounds/u17/attempt/`. Java.

## At minute zero

"We are building the part of a phone browser that decides which tabs stay in memory.
A loaded page is expensive to keep, so the browser cannot keep them all. I want a
class, `TabKeeper`. The browser calls `open(url, page)` when a page has loaded, and
`visit(url)` when the user switches to a tab. You have forty-five minutes, and I want
code that runs."

That is all that is said. Everything else you have to ask for. On the page
(`prep/u17.html`) you type each question and the interviewer answers it.

## At minute thirty

The second thing the interviewer says is on the page, behind a reveal. Open it when
the clock shows 15:00 left, and not before.

## Grading

    bash prep/rounds/u17/grade.sh core      at minute thirty
    bash prep/rounds/u17/grade.sh twist     at the end

The oracle calls `TabKeeper` only. The rest of your design is yours.
