# Page comments: ids and what became of them

One tool, `assets/js/annotate.js`, on the blog, the explainers and the hubs. A
comment has one id from the page to Larry and back, so he can close it however
it reached him. The Cockpit's half is `page_comments.py` (its story 427).

## The id

`n` and eight hex digits, as `n8b0cd805`. It is made from the time and the
quote, so editing the note or its intent keeps it.

## Passing comments on without Send

A tool that reads the page (the Edge bridge) takes them from
`blogAnnotate.comments.list()`:

```json
[
  {
    "id": "n8b0cd805",
    "page": "https://idvork.in/staying-afloat",
    "quote": "the exact words",
    "note": "what Igor said",
    "intent": "fix"
  }
]
```

`intent` is `note` unless a tool gave another: the comment box asks for no kind.

It lists the page's open comments: not the sent ones, and not the ones Larry
has closed as far as the page knows (it asks only while Comments are on).

Give Larry `id` and `page` with each comment, both unchanged. One line each:

```
n8b0cd805 https://idvork.in/staying-afloat [fix] "the exact words" — what Igor said
```

`page` is the tool's own name for the page. On a preview it can differ from the
address bar, and a comment filed under the wrong one never folds.

## Closing them

On the Cockpit's machine, from `~/gits/cockpit`:

```bash
./page_comments.py handled n8b0cd805 "cut the second table" --commit abc1234
./page_comments.py wont    n8b0cd805 "the joke is the point"
./page_comments.py reopen  n8b0cd805
```

Add `--page <page>` for a comment that was never sent: the Cockpit has not seen
its id. A sent one shows its id at the end of its line in the chat:
`1. [fix] "the exact words" — what Igor said (n8b0cd805)`.

## The states

| State   | Set by                                     | On the page                                         |
| ------- | ------------------------------------------ | --------------------------------------------------- |
| open    | a Send that did not get through, or a tool | marked, and counted on the bar's icon               |
| sent    | Send in the comment box, or on Comments    | grey mark until a reload; under "Sent (n)"          |
| handled | Larry's command                            | under "Handled (n)" with his line, out of the count |
| wont    | Larry's command                            | the same, reading "Won't do"                        |
| open    | Igor's Reopen, or `reopen`                 | back in the count; Send on Comments sends it        |

Comments is in the menu of the bar's icon while any comment here is not sent,
unfinished or handled. Before Larry is connected the bar has its own Send.

Igor's edit of a handled one sends it again, under the same id. One a tool edits
after Larry closed it stays open. The tool never deletes one by itself.

## The wire

`GET <Cockpit>/page-comments?page=<page>[&alias=<path>]...`

```json
{
  "ok": true,
  "states": {
    "n8b0cd805": {
      "state": "handled",
      "ts": "2026-12-23T10:41:07.512-08:00",
      "what": "cut the second table",
      "commit": "abc1234"
    }
  }
}
```

An id that is not there is open. A public site gets only its own pages.

`POST <Cockpit>/page-comments {page, id, ts, aliases?}` reopens the comment
closed at `ts`. No request can mark one handled.

`POST <Cockpit>/blog-review` carries `id` on each annotation, and `reopened`
(the `ts` of the closing it undoes) on one Igor reopened.

## Without the page: a loader of its own

A browser extension can run the same `annotate.js` in a script space of its
own, on any page. It sets `window.annotateTransport` (how a message goes and
how answers come back) and `window.annotateRoot` (where the tool draws, a
closed shadow root), and `blogAnnotate.close()` takes the tool away again. The
file's header has the shapes, under FOR A LOADER THAT IS NOT A PAGE.

Such a tool sends each comment as a chat message on the page's thread:

```
"the exact words" — what Igor said
Place: main > p:nth-of-type(3), match 2 of 2, after "words before", before "words after"
```

A kind other than `note`, which only a tool gives, goes first:
`[fix] "the exact words"`. The last line says where the words were: tag names
and counts only, never an id, a class or another attribute. `match` is there
when the page has the words more than once. The blog's `/blog-review` carries
the place as `selector`, `match` and `matches` on each annotation.

It never asks for the states above, so Larry can't close its comments by id.

The bar's health dot is live only when the loader brings
`annotateTransport.status()`, which answers what `GET /larry/status` does. It
runs on every page the tool is on, so it is told nothing about the page. Without
it the dot is grey until something is sent, then says how the last try went.

It has no Talk unless the loader brings `annotateTransport.talk`: a microphone
of its own, so that no site is granted one, and a way to post to
`/point-review`. There Stop keeps the recording and only Send sends it, the
words do not show while you speak, and what you pointed at goes without the
page's ids and file names.
