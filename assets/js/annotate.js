/*
  annotate.js — comments on a page, sent to Larry: the one copy, for every site.

  WHO LOADS IT. The blog, on every post (_includes/annotate.html). The
  explainer sites, through idvorkin-ai-tools.github.io/assets/annotate.js, a
  loader that names this file's idvork.in address. The Cockpit's trip pages,
  from the Cockpit's own copy, which it takes from this repo's main branch.
  So a merge here changes all three at once, and runs on their origins, where
  a GitHub token, the Cockpit address and the Cockpit itself are in reach:
  never load another script from here, and never read a stored secret for a
  site that did not before. The one exception is the Cockpit's own dictation
  code, on a tap of Talk, from the page's own host or DEFAULT_COCKPIT and no
  other saved address (talkWords).

  SETTINGS, all optional. The blog's are data attributes on #blog-annot-meta:
  data-permalink, data-title, data-site-url, data-source-path (its file in the
  blog repo) and data-aliases (its earlier addresses). Any other site sets
  window.blogAnnotateSettings before this file runs:
    repo, branch   the page's GitHub repo ("owner/name") when its address does
                   not say (<owner>.github.io/<repo>/…), and the branch the
                   site is published from when that is not main
    buttons        more buttons for the floating bar: [{id, label, title,
                   text, run}]
    page()         {permalink, title} for a page that changes in place;
                   asked each time, and the marks, the chat and Talk follow
    keepSent       true: a sent note's grey mark outlives a reload (see ON THE
                   PAGE)
    gist           false: no note ever goes to a gist, by button or fallback,
                   for a site whose text must reach the Cockpit only
    targets        a selector for elements commented on whole, by a tap:
                   data-comment is the kind, data-quote the quote (else its
                   text). A quote that is no element's (a point on a map, given
                   to blogAnnotate.offer) is marked on [data-comment-area=kind]
    skip           a selector for the page's own boxes, never quoted
    onBox(card)    called with the open note box, before it takes the focus
    thread         {send(note), read()}, both promises: the page has a thread
                   of its own. send takes {id, kind, quote, intent, note,
                   permalink}, the same id on a retry; read answers
                   GET /page-chat's {messages}. Comments are then always on,
                   with no toggle, address, pairing, token, gist, Check, Chat
                   panel or Talk, none of their storage keys is read, and the
                   pill shows only while notes wait or a send is reported.
  FOR A LOADER THAT IS NOT A PAGE (a browser extension, which runs this file in
  a script space of its own). All optional and read once, as this file starts;
  a page that sets none is as it was. They are taken only when they are what
  they should be: an element with such an id is a window property too.
    window.annotateTransport   {send({page_url, title, text, id, reply_to?}),
                   read({page, after})}, both promises of what POST and GET /page-chat
                   answer, or a rejection whose message can be shown. {ok: false,
                   error} says nothing was taken; with `unknown: true`, as with
                   a rejection, that it may have been. The tool
                   then never fetches. Comments are on, and there is no toggle,
                   address, pairing, token, gist, Check card or open PRs, and
                   Talk only with `talk` (below).
                   Nothing goes to `send` before the reader sends it, and `read`
                   is called only for a page something was sent from. The page
                   can put line breaks into a box here, so they never send: in
                   the note box two presses of Enter do, in the chat box one.
                   A note that did not go is not sent again by itself.
                   Such a tool shares the site's localStorage with the page, so
                   notes and drafts never go there: they go to the transport's
                   `storage` (getItem, setItem, removeItem, key, length), or
                   without one stay in memory, on the transport object.
                   #blog-annot-meta is not read: it would be the page's word.
                   A page whose query names it needs the `page` setting.
    annotateTransport.status()   a promise of what GET /larry/status answers
                   ({state, why?, queued?}), for the bar's health dot. It is
                   asked once a minute and on a tap of Larry's row, on every
                   page the tool is on, so it is given nothing: no address, no
                   title. Without it the dot says how the last send or read
                   went, and is grey before the first.
    annotateTransport.talk   {open(), send(body)}: Talk, with a microphone that
                   is the loader's, so the site is never granted one. `open`
                   resolves to a recorder for one recording, shaped as a
                   MediaRecorder (mimeType, state, start, stop, onstart with a
                   timeStamp on the page's event clock, ondataavailable,
                   onstop), with close() to turn the microphone off and, when it
                   can tell, level(): 0 to 1, or null. A rejection's message is
                   shown. `send` gets the body of a POST to /point-review and
                   promises what that answers, as above. Stop keeps the
                   recording and Send sends it. No live words, and no page id or
                   file name in what was pointed at.
    window.annotateRoot   an element or a shadow root, which may be closed: every
                   part and style goes in it. Only the highlight on the quoted
                   words stays in the page. With a shadow root, keys and clicks
                   in the tool stop there, so they are not the page's shortcuts
                   (a page that listens in the capture phase still sees them).
                   Its text selects and copies as any text does, so a page can
                   read what is selected in it, even in a closed root, and a
                   text box that has the focus.
  blogAnnotate.close()   takes everything away: parts, styles, listeners, timers.
                   What was typed is kept first and is there when this file runs
                   again. {ok: true}, or {error} and still open when the words
                   (or a recording) could not be kept.
  Colors: --annot-bg, --annot-fg, --annot-soft, --annot-accent and
  --annot-accent-fg on the page restyle the note box and the bubble.
  Raise SETTINGS_VERSION when a setting changes meaning or goes away.

  NO NETWORK UNTIL USED. Every reader gets a 💬 toggle (Igor 2026-11-21:
  "everyone can see the chat box") that turns Comments mode on and off live
  (no reload; aria-pressed and a blue fill say it is on; the tooltip names
  the page path). On the blog it sits in the navbar right after the navbar's
  own GitHub link to the post's source; a page without that link gets a
  floating top-right pair instead (GitHub link + toggle, placed under any
  header band). Building it is DOM only: no request until the reader sends
  something, and none ever to a Cockpit this browser has not saved, except
  when the reader clicks Connect or Check.

  OWNER vs READER. The setup prompts (Cockpit address, GitHub token), the
  `#larry-cockpit=` fragment, the health dot and the open-PR badge are the
  owner's alone. A browser is the owner's once ?annotate=1 or the shortcut
  has been used there (localStorage `blogAnnotateOwner`), or it has a saved
  token or Cockpit address, or it is on localhost or the tailnet, or it
  already had Comments on before the toggle shipped (`blogAnnotate=1` with
  no `blogAnnotateToggleSeen`, which the first toggle click writes). A
  reader without Larry can still comment; Send opens the review card with
  "Copy for Igor" (readable text led by the page URL), plus "Upload to
  gist" only when a token is saved.

  Enable  : visit any post with ?annotate=1  (persists; marks owner)
  Disable : visit any post with ?annotate=0
  Toggle  : the 💬 button, or Cmd/Ctrl+Shift+A on desktop (marks owner)
  Banner  : "💬 Comments" in the local dev banner toggles it live (no reload)

  Once enabled: select text -> a small "Comment" bubble appears near the
  selection -> tap it (or press Enter) -> type a note -> Send (or
  Cmd/Ctrl+Enter). The box is the quote, the text and Send. Escape and a click
  outside close it and keep the words; so does the × a touch screen gets. A
  note is kept in localStorage before it goes, and leaves once it is delivered.
  Enter-Enter also sends, for hands-free dictation: at the END of a
  non-empty note, a second trailing newline within ENTER_SAVE_MS (400 ms) of
  the first, or one change that appends two or more trailing newlines,
  trims the trailing whitespace and sends. Slow Enters and Enters mid-text
  stay line breaks (see noteEnterStep).
  ON THE PAGE: while Comments are on, each waiting note's quote is highlighted
  with a 💬 after it; click it (or Tab to it and press Enter) for the note,
  Edit and Delete. A sent note's mark stays, greyed, until the page is
  reloaded; with `keepSent` it stays after that too, and its popup has "Remove
  mark". The highlight is the CSS Custom
  Highlight API, so the article's DOM is never touched; a browser without it
  gets the 💬 alone. A quote no longer on the page is marked in the comments list.
  WHAT BECAME OF A NOTE (Cockpit story 427, docs/page-comments.md): open, then
  sent, then handled or won't do, the last two said by Larry on the Cockpit's
  own machine, by the note's id, with one line on what changed. With a Cockpit
  known and notes of this page kept here, the page asks GET /page-comments
  when it loads, when it comes back to the front and with each status check. A
  note Larry closed moves from the open or sent ones to HANDLED_KEY: it loses
  its mark, leaves the count, and is under "Handled (n)" on the comments card,
  with Reopen and Edit. Either one makes it open again, as does an edit made
  after he closed it. The tool never deletes a note by itself. A page with its
  own `thread` has none of this.
  FOR TOOLS: `blogAnnotate.comments` is how a browser extension reads and
  writes the notes, by the same paths as the buttons, so it needs no element
  ids. Plain JSON in and out, notes as plain text, ids stable across reloads,
  and never a dialog: anything that cannot be done answers {error}.
    list() [{id, page, quote, note, intent}]   this page's open notes; id and
                                         page are what Larry closes one with
    add({quote, note, intent?})          turns Comments on; saves, never sends
    edit(id, {note}), remove(id), show(id)
    send() -> Promise {ok, count}        all of them, as SEND TO LARRY says
    chat() -> Promise {messages: [{author, time, text}]}
  Double-click (or double-tap) INSIDE the selection while the bubble shows
  opens the note box for that selection, same as tapping the bubble. The
  browser collapses the selection on the first press, so the selection is
  snapshotted then; the second press within DOUBLE_PRESS_MS and
  DOUBLE_PRESS_PX (see isDoublePress) opens it and suppresses the word
  select. If the double-clicked spot already carries a saved, not-yet-sent
  note on this page, that note opens for editing instead (Send replaces it).
  With no selection, a double-click keeps the browser's word select.
  The bar's "Read comments" ("Comments" once Larry is connected) opens the
  comments card, the list of them. There the batch goes to a SECRET gist
  (description `blog-review: <permalink>`) or to the clipboard.

  THE BAR (Apple's guidelines, blog-qt4x): "the pill" in these notes. It has
  three shapes.
  CONNECTED (Igor 2026-12-29, "so I don't waste so much space"): once Larry's
  address is known, or through a loader's transport, it is one 48 px icon at
  any width. Its health dot is green when Larry is idle, amber when busy, grey
  when that is not known, and red with a "!" when he can't be reached; its
  badge is how many comments and chat messages are not sent. A tap opens a menu
  above it: Larry's state in words, which opens the Check card, then Chat and
  Talk. "Connect to Larry" joins them while he can't be reached, open PRs when
  there are any, and "Comments" while any here is not sent, unfinished or
  handled. The note box is the way to send, so there is no Send: a comment that
  waits here (reopened, or added by a tool) goes from the comments card.
  NOT CONNECTED, on a phone (PHONE), it is two 44 px icons, More and Chat. More
  opens a menu above it with the rest as icon and words; its badge is the number
  of comments to send. On a wide screen everything is in the bar, with words.
  A page with its own `thread` has neither More nor the one icon: Read comments
  and Send are the whole bar.
  An icon shows its name while held (which does nothing else) or focused from
  the keyboard, and spells out what it can't say alone ("Chat · draft", "Retry
  talk"). How a send or Talk went shows for a moment beside the one icon, or
  above the two.

  INTENT: the kind of a note (fix / cut / rewrite / expand / check / question /
  note). The box gives none, so a note is a "note", and that one is never
  shown. A tool can still give a kind (FOR TOOLS), and older notes have one.

  PAGE VERSION: recorded per annotation so a stale anchor is detectable later.
  What this site actually exposes was checked before writing this (2026-08):

    * No `last_modified_at` in any `_d/*.md` frontmatter (0 of 266).
    * `_config.yml` loads only jekyll-redirect-from + jekyll-paginate; nothing
      in _layouts/_includes references `site.github.*`, so there is NO
      `site.github.build_revision` and no git SHA in the built page.
    * The served HTML carries no generator / revision / version meta tag.
    * GitHub Pages DOES send a real `Last-Modified` header, which the browser
      surfaces as `document.lastModified` — but it is the SITE DEPLOY time,
      byte-identical across every page (verified: /timeoff-2026-07, /22 and
      /40yo all returned the same value). It identifies the build, not the post.

  So the marker below is: the deploy stamp (real, coarse) plus a length and an
  FNV-1a digest of the rendered article text (exact, per-post, derived from the
  bytes actually annotated). blog_review.py adds the per-post signal git
  already knows: whether the markdown was committed after the note was written.

  ORIGIN: recorded next to every `permalink`, at both the batch and the
  annotation level. `permalink` alone cannot tell you WHICH server you were
  reading — a note taken against the local Jekyll preview and one taken
  against the live site are byte-identical without it. `location.origin` is
  scheme + host + port, so `https://idvork.in` and
  `http://<machine>.<tailnet>.ts.net:4000` are distinguishable.

  `location.href` is deliberately NOT recorded: beyond origin + permalink it
  only adds the query string and fragment, which here means `?annotate=1` and
  whatever heading you last clicked — tool state, not page identity.

  CHAT PANEL: "Chat" in the pill opens a small panel (bottom right) for
  talking to Larry about this page, typed or dictated (Enter sends,
  Shift+Enter is a line break, two trailing newlines also send). Each
  message goes to `<Cockpit>/page-chat` (Cockpit story 171), the page's own
  Cockpit thread keyed by the permalink and made on its first message, so
  the same conversation is in the Cockpit; his replies there show in the
  panel, polled every CHAT_POLL_MS while it is open and the tab is visible.
  Each earlier day opens with a line saying how long ago it was.
  CARDS (Cockpit story 501): a Cockpit that sends `cards` ([{id, title, state,
  says, rows, answer?, more?, doing?}], ids being those of `messages`) has the
  chat drawn as one card per question: its short answer, then what was asked
  about it. The box starts a new question; "Ask about this" makes the next
  message a follow-up, whose POST carries `reply_to`, the card's id. Without
  `cards` the panel shows messages, as before.
  A renamed page also sends its earlier addresses (`redirect_from`, as
  `aliases`), so it keeps their thread (Cockpit story 425); a Cockpit that
  predates that ignores them. Same Cockpit address as SEND TO LARRY. A Cockpit that predates the
  route looks the same as one out of reach (its 404 has no CORS header):
  the panel says "can't reach the Cockpit, or it has no page chat yet"
  and keeps the text; a resend of the same text reuses its id. The inline
  comments are unchanged by it. Larry's messages render their Markdown and
  URLs in Igor's render as links (built as nodes, never innerHTML). After the first send on a brand-new thread the
  panel re-reads it from the start, so the Cockpit's page-details opener
  sits above that message. Copy, beside Send, puts the message and the page
  URL on the clipboard. It shows only without a Cockpit, or while the last try
  failed to reach it, when it is the one way on (a reader is never prompted for
  an address). The poll never gives up: a failure backs off
  (4 s doubling to 60 s) and keeps trying, and the tab coming back, a
  back-forward-cache restore, the network coming back or "Try again" polls
  at once. The error line says what failed (network refused, timeout or
  HTTP status), when the last success and attempt were, the retry count
  and wait, the Cockpit host and whether the tab was hidden; "Details"
  opens the Check card, whose report carries the last 20 polls.

  TALK WHILE POINTING (Cockpit story 317, cockpit-86l): the microphone in the
  pill, shown only with a Cockpit address and a browser that records
  (MediaRecorder + getUserMedia). Press it, talk while pointing with the
  mouse, a finger or the Pencil, press Stop (or it stops at TALK_MAX_MS).
  A box opens at the bottom, in the pill's place, with a bar that moves with
  the sound the mic picks up. The words appear in it as they are said, to be
  fixed before Send; the send arrow while still talking stops first. "Send + next" (the arrow
  and a circular one) sends
  and listens again on the same microphone, for one point after another: the
  send goes on behind the new recording, and one that fails comes back into
  the box once nothing else is in it. The words come from the
  Cockpit's one dictation client, `<Cockpit>/assets/textbox.js`
  (`TextBox.prepare` and `dictate`, its story 429), loaded on the first Talk and fed the
  recording's own microphone. The recording starts when the microphone opens and
  waits for none of that: the words join when they can, and what was said before
  is played to them through a delay line. Where the client can't be had, or its
  relay drops, the box says so, the recording goes on, and with no words to look
  over Stop sends it, as it did before there was a box.
  The block under the pointer gets a faint red outline meanwhile. One POST
  to `<Cockpit>/point-review` carries the recording (base64) and the
  pointer trace on the recorder's clock: each sample is ms since the
  recorder's start event, both from event.timeStamp, with the block under
  the point (tag, nearest heading, its text) and the word under it,
  resolved here because the Cockpit sees only the trace. The Cockpit
  transcribes it with word timings, pins each word to what was under the
  pointer when it was said, and posts one message on the page's thread
  (the chat panel's). `text` is the box when Send was pressed, and those are
  the words it pins; `text_whole: false` says the live words began too late or
  stopped early, so the recording is what was said. Mic and pointer listeners exist only while
  recording; Comments off mid-recording stops the mic and sends nothing: the
  recording waits in the box, there when Comments come back. A failed send
  keeps it too (same id, so a duplicate wakes nobody), until the page reloads. There is no gist
  fallback for audio.

  PLACE (asked for so that repeated words can be told apart): a
  note on selected text knows where it was made: `selector` (tag names and
  counts, the shortest path that finds only that element; never an id, a class
  or another attribute, which can be private) and, when the words are on the
  page more than once, `match` of `matches`. /blog-review gets them as fields
  beside prefix and suffix. A chat message gets one last line: Place: main >
  p:nth-of-type(3), match 2 of 2, after "...", before "...". The mark on the
  page goes by them too, where the words around two matches are the same.

  NOTHING TYPED IS LOST. What is in the note box, the chat box and Talk's box
  is kept as it is typed, by page and by spot (the quote, or the note being
  edited), so a reload, a tap outside the box, Escape or another page never
  costs a word. The same spot opens with it again, and the comments card lists it under
  "Unfinished". It ends when it is saved, sent, discarded or emptied. A chat
  message is stored with its id before it goes and leaves only once the Cockpit
  has it; until then its bubble says "Not sent", with Retry (the same id, which
  the Cockpit takes once) and Edit. A note tried in a batch is tried again in
  that batch, for the same reason. Where the browser refuses to store, the
  words last while the page is open: the box says so, and leaving asks first.
  Dictation's late words go where the box's text went, and a Send pressed while
  the Cockpit's text box is listening waits for them. Not kept: a Talk
  recording, which is too big; its words are, for the chat box.

  SECURITY: the GitHub PAT lives ONLY in this browser's localStorage under
  `blogAnnotateToken`. It is never committed, never sent anywhere except
  api.github.com. Use a fine-grained/classic token with the `gist` scope
  ONLY — nothing else.

  DIFF VIEW: the dev banner's "Diff vs main" (src/rich-diff.ts) hides the
  article and shows a rendered diff in its place. A selection there is handed
  to src/annotate-anchor.ts (window.blogAnnotateDiffSelector, registered by
  the diff), which drops struck-out text and re-anchors the quote against the
  real article, so the note is the one you'd get selecting on the page. It
  adds `diff: {inserted: all|some|none, anchoredTo: page|diff-view}`. The page
  version is always measured on the real article, never the diff DOM.

  Larry reads the batches back with scripts/blog_review.py.

  SEND TO LARRY: Send in the note box, "Send 2 comments" on the comments card
  once Larry is connected, and until then the pill's Send button, greyed out
  while nothing is buffered or a send is in flight; on a
  phone it is then left out. Send groups
  the buffer into one batch per page and clears only the batches that were
  delivered; on any failure the buffer stays and the review card opens with
  the gist/clipboard fallback. Where a batch goes depends on the host:

    * Tailnet host (`location.hostname` ends in `.ts.net`) or localhost: to
      the Cockpit on the SAME hostname over https at the default port
      (`/blog-review`); no host is written here. Only these hosts get the
      health dot (`/larry/status`) without a saved address: red is down or
      unreachable (off the tailnet).
    * Anywhere else (idvork.in) with a saved Cockpit address: the same POST
      and health dot, against the origin in localStorage `blogLarryCockpit`
      (that Cockpit must allow CORS from this site, plus the
      Private-Network preflight). The address is saved once, either by the
      prompt on the first Send or by opening any page with the fragment
      `#larry-cockpit=<origin>` (a fragment, never a query, so it stays out
      of server logs; it strips itself, and asks before saving, naming the
      address, with No as the default). The fragment is saved only in the owner's
      browser (see OWNER vs READER); on a new device use Connect (below)
      or open `?annotate=1#larry-cockpit=<origin>` and tap Yes. Only an https origin on a tailnet name or
      localhost is accepted, origin only, re-checked on every read. A POST
      that fails, errors or hangs past COCKPIT_TIMEOUT_MS sends that batch
      and the rest of the Send to gists below (token asked for only then).
    * Connect (Cockpit story 196): with no saved address, or a saved one
      whose status or chat fetch just failed (igor2-88g.1652), the pill and
      the chat panel show "Connect to Larry". It gets a challenge from `<Cockpit>/pair/start`
      (bound to this origin), Igor types it into the Cockpit's "Pair a
      page" and types the 6-digit number it shows back here
      (`/pair/redeem`; 5 min, single use). Then the address is saved as the
      fragment saves it. DEFAULT_COCKPIT is the Cockpit it pairs with
      (published with Igor's OK); the address box shows it and takes another
      if that one can't be reached. The Cockpit's box also offers one-click
      `#larry-cockpit=` links for a browser with the Cockpit open.
    * Check (blog-qxt7, Igor 2026-11-27: "maybe add a debug button"): the
      pill's Check connection opens a CONNECTION CHECK card that says, line by line,
      where the link to the Cockpit breaks. (1) The address: this host on
      the tailnet, else the saved `blogLarryCockpit`, a saved value the
      validator rejects (shown raw), or "not paired", in which case it tests
      DEFAULT_COCKPIT as Connect would. (2) GET `/larry/status` with its
      time: an HTTP status, no answer within COCKPIT_TIMEOUT_MS (off the
      tailnet), or a fetch the browser refused, which it never explains (not
      on Tailscale, DNS, certificate, CORS or a Local Network Access block).
      Then Chrome's Local Network Access permission for this site, from
      `navigator.permissions` (granted, denied, prompt or unknown), read
      after the status fetch since that fetch is what raises the prompt: a
      public page needs it to fetch a tailnet address, and a denied or
      dismissed prompt fails as that same bare network error. When the
      Cockpit answered, a denied or undecided permission is only noted. (3) GET `/page-chat` for this page, the poll's query without `after`:
      status and message count only. (4) The page origin, whether storage
      is persistent (`navigator.storage.persisted()`), and the user agent.
      "Copy report" copies the lines; "Send report to Larry" posts them to
      this page's chat thread, only to the saved (or same-host) Cockpit and
      only when its status answered. The report never carries message text,
      the token or the buffer. Pairing itself is unchanged.
    * Fallback, or a Send whose address prompt was cancelled: one SECRET
      gist per batch, through the same gist write and token as "Upload to
      gist". Description
      `blog-review: <permalink>`, one file `review.json`: the upload's shape
      plus `schema: "blog-review-batch/1"`, `batch_id`, `via: "send"`,
      `page_url`, `site_url` and `source_path`. A watcher lists the token
      owner's gists (`GET /gists?since=…`), takes those with the
      description prefix it has not seen, and dedupes resends on `batch_id`.
      No gist id is written here: every batch makes its own gist.

  OPEN PRS: in comment mode the pill also says "This page has N open PR(s)"
  with links, when an open PR on idvorkin/idvorkin.github.io changes this
  page's source file (`page.path`, e.g. `_d/whats-left.md`). It reads
  GitHub's public API unauthenticated (60 requests/hour per IP): one list of
  open PRs plus one file list per PR, cached in sessionStorage for
  PR_CACHE_MS, and any failure shows nothing. The gist token is never sent
  there. Readers never trigger it: it runs only after the flag check.
*/
(function () {
  "use strict";

  var FLAG_KEY = "blogAnnotate";
  var TOKEN_KEY = "blogAnnotateToken";
  var BUF_KEY = "blogAnnotateBuffer";
  var SENT_KEY = "blogAnnotateSent"; // sent notes Larry has not closed
  var HANDLED_KEY = "blogAnnotateHandled"; // the ones he has, with his line
  var COCKPIT_KEY = "blogLarryCockpit"; // saved Cockpit origin, off-tailnet
  // The Cockpit Connect pairs with, published with Igor's OK (2026-11-22,
  // Cockpit story 196): pairing is only a challenge and a number. Only a click on
  // Connect sends to it; Send and Chat use the saved address alone.
  var DEFAULT_COCKPIT = "https://c-5004.squeaker-teeth.ts.net";
  var COCKPIT_TIMEOUT_MS = 8000; // a hung POST off the tailnet falls back
  var DRAFT_KEY = "blogAnnotateDraft:"; // + page and spot, see NOTHING TYPED IS LOST
  var UNSENT_KEY = "blogAnnotateUnsent:"; // + a chat message's id
  var PR_CACHE_KEY = "blogAnnotateOpenPrs"; // sessionStorage
  var PR_CACHE_MS = 10 * 60 * 1000;
  var BLOG_REPO = "idvorkin/idvorkin.github.io";
  var REPO_API = "https://api.github.com/repos/" + BLOG_REPO;
  var CTX = 30; // chars of prefix/suffix context (W3C TextQuoteSelector)
  // See SETTINGS. The Cockpit takes a new copy of this file only while this
  // number is the one it was written for: raise it when a setting changes
  // meaning or goes away, never when one is added.
  var SETTINGS_VERSION = 1;
  var GIVEN = window.blogAnnotateSettings || {};
  // See FOR A LOADER THAT IS NOT A PAGE.
  var TRANSPORT = (function (t) {
    return t && typeof t.send === "function" && typeof t.read === "function"
      ? t
      : null;
  })(window.annotateTransport);
  // The loader's own microphone and its own way to /point-review, or null.
  var TALK = (function (t) {
    return t && typeof t.open === "function" && typeof t.send === "function"
      ? t
      : null;
  })(TRANSPORT && TRANSPORT.talk);
  var ROOT = (function (r) {
    var node = r && (r.nodeType === 1 || r.nodeType === 11);
    return node && r.id !== "annotateRoot" ? r : null;
  })(window.annotateRoot);
  var SHADOW = ROOT && ROOT.host ? ROOT : null;
  var THREAD = TRANSPORT ? null : GIVEN.thread || null;
  // Larry is reached by other means than a saved address.
  var OWN_WAY = !!(THREAD || TRANSPORT);
  var GISTS = !OWN_WAY && GIVEN.gist !== false;
  var TRANSPORT_TIMEOUT_MS = 20000;
  var SENT_FROM_KEY = "blogAnnotateSentFrom:"; // + page: something was sent
  var ENTER_SAVE_MS = 400; // two trailing Enters this close together send the note
  var DOUBLE_PRESS_MS = 500; // two presses this close in time and space are a double-click
  var DOUBLE_PRESS_PX = 24;

  // ------------------------------------------------ parts, listeners, storage
  // Everything the tool puts in the page goes through these, so close() can
  // take it away.
  var home = null; // holds the parts: in ROOT, or off the page once closed
  var parts = [];
  var undo = [];
  var closed = false;
  if (ROOT) {
    home = document.createElement("div");
    if (SHADOW) {
      // A press between the controls keeps the focus, and so the keys, here.
      home.tabIndex = -1;
      home.style.outline = "none";
    }
    ROOT.appendChild(home);
  }
  function put(el, where) {
    parts.push(el);
    return (where || home || document.body).appendChild(el);
  }
  function byId(id) {
    return home ? home.querySelector("#" + id) : document.getElementById(id);
  }
  // What carries .blog-annot-off for the parts.
  function cover() {
    return home || document.documentElement;
  }
  function on(target, type, fn, capture) {
    if (closed) return; // a late answer: nothing would take it away again
    target.addEventListener(type, fn, !!capture);
    undo.push(function () {
      target.removeEventListener(type, fn, !!capture);
    });
  }
  // On the whole document. It sees a shadow root's events as its host's, so
  // those are heard inside the root, where they have their real target.
  function listen(type, fn, capture) {
    if (!SHADOW) return on(document, type, fn, capture);
    on(
      document,
      type,
      function (e) {
        if (e.target !== SHADOW.host) fn(e);
      },
      capture
    );
    on(SHADOW, type, fn, capture);
  }
  if (SHADOW)
    (
      "keydown keypress keyup beforeinput input compositionstart " +
      "compositionupdate compositionend copy cut paste focusin focusout " +
      "pointerdown pointerup mousedown mouseup click dblclick touchstart " +
      "touchmove touchend touchcancel contextmenu auxclick wheel dragenter " +
      "dragover dragleave drop"
    )
      .split(" ")
      .forEach(function (type) {
        on(SHADOW, type, function (e) {
          e.stopPropagation();
        });
      });
  // A constructed sheet in a shadow root: a page's policy can refuse a <style>.
  function addStyle(text, scope) {
    if (SHADOW && window.CSSStyleSheet && "adoptedStyleSheets" in scope) {
      try {
        var sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        scope.adoptedStyleSheets = [].slice
          .call(scope.adoptedStyleSheets)
          .concat([sheet]);
        undo.push(function () {
          scope.adoptedStyleSheets = [].filter.call(
            scope.adoptedStyleSheets,
            function (s) {
              return s !== sheet;
            }
          );
        });
        return;
      } catch (e) {
        /* a <style> then */
      }
    }
    var el = document.createElement("style");
    el.textContent = text;
    put(el, scope === document ? document.head : home);
  }

  function memoryStore() {
    var held = {};
    return {
      getItem: function (k) {
        return Object.prototype.hasOwnProperty.call(held, k) ? held[k] : null;
      },
      setItem: function (k, v) {
        held[k] = String(v);
      },
      removeItem: function (k) {
        delete held[k];
      },
      key: function (i) {
        return Object.keys(held)[i] || null;
      },
      get length() {
        return Object.keys(held).length;
      },
    };
  }
  // On the transport, so it outlives a close().
  if (TRANSPORT && !TRANSPORT.storage) TRANSPORT.storage = memoryStore();
  // Asked each time: where it is blocked, naming localStorage throws.
  function store() {
    return TRANSPORT ? TRANSPORT.storage : localStorage;
  }

  // Is `press` ({t, x, y}) the second half of a double-click or double-tap
  // begun by `prev` (the previous press, or null)? Decided by hand rather
  // than from the `dblclick` event because a double-tap on a phone fires
  // none, and by then the browser has replaced the selection with a word.
  function isDoublePress(prev, press) {
    if (!prev) return false;
    var dx = press.x - prev.x;
    var dy = press.y - prev.y;
    return (
      press.t - prev.t >= 0 &&
      press.t - prev.t <= DOUBLE_PRESS_MS &&
      dx * dx + dy * dy <= DOUBLE_PRESS_PX * DOUBLE_PRESS_PX
    );
  }

  // See INTENT. Keep in sync with INTENTS in scripts/blog_review.py.
  var INTENTS = [
    "fix",
    "cut",
    "rewrite",
    "expand",
    "check",
    "question",
    "note",
  ];
  var DEFAULT_INTENT = "note";

  // Enter-Enter send rule (`save` in its answer), decided from the textarea's
  // value before and after one input event (not keydown: dictation and phone
  // keyboards often send no usable Enter key). `lastAt` is when the previous
  // event appended a lone trailing newline, or null. A change counts only when
  // it appends to the old value with the caret at the end; its trailing
  // whitespace run gives the number of Enters it added.
  function noteEnterStep(prev, next, caretAtEnd, lastAt, now) {
    if (!caretAtEnd || next.slice(0, prev.length) !== prev) {
      return { save: false, lastAt: null };
    }
    var tail = /\s*$/.exec(next.slice(prev.length))[0];
    var enters = tail.split("\n").length - 1;
    var hasText = next.trim() !== "";
    if (enters >= 2) return { save: hasText, lastAt: null };
    if (enters === 0) return { save: false, lastAt: null };
    if (hasText && lastAt !== null && now - lastAt <= ENTER_SAVE_MS) {
      return { save: true, lastAt: null };
    }
    return { save: false, lastAt: now };
  }

  // Should this keydown open the composer for the selection's bubble?
  // Plain Enter only, bubble showing, composer shut, focus not in a field,
  // button or link (Igor 2026-11-21: "when I have selected text and the
  // comment button is up, and I hit Enter, I want to open the comment box").
  function enterOpensComposer(e, isLive, composerOpen, bubbleShown) {
    if (!isLive || composerOpen || !bubbleShown) return false;
    if (e.key !== "Enter" || e.repeat || e.isComposing || e.defaultPrevented)
      return false;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
    var t = e.target;
    if (t && t.nodeType === 1) {
      if (t.isContentEditable) return false;
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName)) return false;
    }
    return true;
  }

  // {repo: "owner/name" | "", path: "file in that repo" | ""} for a page on a
  // GitHub Pages project site. `override` is the `repo` setting.
  // ponytail: assumes the site is served from the repo root with no build
  // step, true of every explainer today; a site with a build output folder
  // would need the repo plus a path prefix.
  function pageSource(hostname, pathname, override) {
    var segs = String(pathname || "/")
      .split("/")
      .filter(function (s) {
        return s !== "";
      });
    var repo = String(override || "").trim();
    if (!repo) {
      var m = /^([a-z0-9-]+)\.github\.io$/i.exec(String(hostname || ""));
      if (!m || !segs.length) return { repo: "", path: "" };
      repo = m[1] + "/" + segs[0];
    }
    // With an override the site is served from the host root (the org index
    // itself), so no path segment names the repo.
    var rest = override ? segs : segs.slice(1);
    var path;
    if (!rest.length || /\/$/.test(pathname)) {
      path = rest.concat(["index.html"]).join("/");
    } else {
      var last = rest[rest.length - 1];
      if (last.indexOf(".") < 0) rest[rest.length - 1] = last + ".html";
      path = rest.join("/");
    }
    try {
      path = decodeURIComponent(path);
    } catch (e) {
      /* keep it encoded */
    }
    return { repo: repo, path: path };
  }

  // The blog's settings, on #blog-annot-meta. Read when asked: the script may
  // run before the body is there.
  function meta() {
    if (TRANSPORT) return {};
    var el = document.getElementById("blog-annot-meta");
    return (el && el.dataset) || {};
  }

  // The file this page is made from: {repo, path, branch}, "" when unknown.
  function pageFile() {
    var path = String(meta().sourcePath || "").replace(/^\.?\//, "");
    if (path) return { repo: BLOG_REPO, path: path, branch: "" };
    var src = pageSource(
      window.location.hostname,
      window.location.pathname,
      GIVEN.repo
    );
    src.branch = GIVEN.branch || "";
    return src;
  }

  // The open PRs (from loadOpenPrs) whose changed files include this page's
  // source file. `path` is Jekyll's `page.path`, relative to the repo root.
  function prsTouchingPath(prs, path) {
    var want = String(path || "").replace(/^\.?\//, "");
    if (!want || !Array.isArray(prs)) return [];
    return prs.filter(function (pr) {
      return (pr.files || []).indexOf(want) !== -1;
    });
  }

  // The wait before the next chat poll after `fails` failures in a row:
  // the base interval, doubling per failure, capped (see CHAT PANEL).
  function chatPollDelay(fails, baseMs, maxMs) {
    var n = Math.max(0, Math.min(fails || 0, 30));
    return Math.min(baseMs * Math.pow(2, n), maxMs);
  }

  // HH:MM:SS in the browser's own time zone, or "never".
  function clockTime(ms) {
    if (!ms) return "never";
    var d = new Date(ms);
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function (n) {
        return (n < 10 ? "0" : "") + n;
      })
      .join(":");
  }

  // What went wrong, from a poll's {kind: network|timeout|http, status, error}.
  function chatFailWhat(f) {
    var what =
      f.kind === "http"
        ? "HTTP " + f.status + (f.status === 404 ? " (no page chat)" : "")
        : f.kind === "transport"
          ? f.error
          : f.kind === "timeout"
            ? "timeout"
            : "network refused";
    var told = f.kind === "http" || f.kind === "transport"; // already says it
    return what + (f.error && !told ? " (" + f.error + ")" : "");
  }

  // The chat's one-line error (see CHAT PANEL): the failure, the last
  // success and attempt, the retry count and wait, the Cockpit host, and
  // whether the tab was hidden. f adds lastOkAt, lastTryAt, fails, nextMs,
  // cockpit and hidden to chatFailWhat's fields.
  function chatFailLine(f) {
    var host = "";
    try {
      host = new URL(f.cockpit).host;
    } catch (e) {
      host = String(f.cockpit || "no Cockpit");
    }
    var parts = [
      "Can't reach Larry: " + chatFailWhat(f),
      "last ok " + clockTime(f.lastOkAt) + ", tried " + clockTime(f.lastTryAt),
    ];
    if (f.fails)
      parts.push(
        "retry " +
          f.fails +
          (f.nextMs ? " in " + Math.round(f.nextMs / 1000) + " s" : "")
      );
    if (f.kind !== "transport") parts.push(host);
    if (f.hidden) parts.push("tab was hidden");
    return parts.join(" · ");
  }

  // One poll from the recent log, for the Check report.
  function chatPollLogLine(p) {
    return (
      clockTime(p.at) +
      " " +
      (p.ok ? "ok " + p.status : "✗ " + chatFailWhat(p)) +
      " " +
      p.ms +
      " ms" +
      (p.hidden ? " (tab hidden)" : "")
    );
  }

  // ---------------------------------------------------- connection check
  // See CONNECTION CHECK. One GET with a timeout, sorted into what the
  // browser lets us tell apart: an HTTP answer, no answer in time, or a
  // fetch the browser refused (it never says why).
  function checkGet(env, url) {
    var t0 = env.now();
    var ctl =
      typeof AbortController === "function" ? new AbortController() : null;
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      if (ctl) ctl.abort();
    }, env.timeoutMs);
    return env
      .fetch(url, { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(
        function (res) {
          return res.json().then(
            function (j) {
              return { status: res.status, ok: res.ok, body: j || {} };
            },
            function () {
              return { status: res.status, ok: res.ok, body: {} };
            }
          );
        },
        function (err) {
          return {
            status: 0,
            kind: timedOut ? "timeout" : "network",
            error: String((err && err.message) || err),
          };
        }
      )
      .then(function (r) {
        clearTimeout(timer);
        r.ms = Math.round(env.now() - t0);
        return r;
      });
  }

  function checkFailText(r, timeoutMs) {
    if (r.kind === "timeout")
      return (
        "no answer in " +
        timeoutMs / 1000 +
        " s (the usual sign of being off Tailscale)"
      );
    if (r.kind === "network")
      return (
        "network error after " +
        r.ms +
        " ms: " +
        r.error +
        ". The browser does not say which: not on Tailscale, DNS, " +
        "certificate, CORS, or a Local Network Access block"
      );
    return "HTTP " + r.status + " in " + r.ms + " ms";
  }

  // Chrome asks before a public page may fetch a private (tailnet) address,
  // and a refused or dismissed prompt surfaces only as "Failed to fetch".
  // The Permissions API is the one place that says so; other browsers
  // don't know the name and reject, which reads as "unknown".
  function localNetworkState(permissions) {
    if (!permissions || typeof permissions.query !== "function")
      return Promise.resolve("unknown");
    return Promise.resolve()
      .then(function () {
        return permissions.query({ name: "local-network-access" });
      })
      .then(
        function (p) {
          return (p && p.state) || "unknown";
        },
        function () {
          return "unknown";
        }
      );
  }

  // A page's earlier addresses (Jekyll's redirect_from: a list, one string or
  // null, some without the leading slash) as paths.
  function aliasPaths(raw) {
    var list;
    try {
      list = [].concat(JSON.parse(raw || "null"));
    } catch (e) {
      return [];
    }
    return list
      .filter(function (a) {
        return typeof a === "string" && a.trim();
      })
      .map(function (a) {
        return "/" + a.trim().replace(/^\/+/, "");
      });
  }

  // In the query, never a header: the poll stays a request with no preflight.
  function aliasQuery(aliases) {
    return (aliases || [])
      .map(function (a) {
        return "&alias=" + encodeURIComponent(a);
      })
      .join("");
  }

  var LOCAL_NETWORK = {
    granted: ["pass", "granted"],
    denied: [
      "fail",
      "denied, so this page cannot reach a tailnet address. Allow " +
        "Local network access in this site's settings (the icon left of the address)",
    ],
    prompt: [
      "info",
      "not decided yet: the browser asks on the first Cockpit request, " +
        "and a dismissed prompt fails as a network error",
    ],
    unknown: ["info", "not reported by this browser"],
  };

  // The steps, in order: {name, status: pass|fail|info, detail}. env:
  // stored (raw localStorage value or null), sameHost, host, fallback
  // (DEFAULT_COCKPIT), page (the page-chat key), aliases, pageOrigin, userAgent,
  // storage (navigator.storage or null), permissions (navigator.permissions
  // or null), fetch, now, timeoutMs, and an
  // optional onStep called as each line lands. Resolves to {steps,
  // cockpit (the address tested), answered (any HTTP status), statusOk}.
  function connectionCheck(env) {
    var steps = [];
    function add(name, status, detail) {
      var s = { name: name, status: status, detail: detail };
      steps.push(s);
      if (env.onStep) env.onStep(s);
    }

    var stored =
      env.stored === null || env.stored === undefined ? "" : String(env.stored);
    var valid = cockpitOrigin(stored);
    var target;
    if (env.sameHost) {
      target = "https://" + env.host;
      add(
        "Cockpit address",
        "pass",
        "this host, " +
          target +
          (stored ? " (saved address " + stored + " is not used here)" : "")
      );
    } else if (valid) {
      target = valid;
      add("Cockpit address", "pass", "saved: " + valid);
    } else {
      target = cockpitOrigin(env.fallback);
      add(
        "Cockpit address",
        "fail",
        (stored
          ? 'saved value "' +
            stored +
            '" is not a Cockpit address (https on a .ts.net name or localhost)'
          : "not paired") +
          "; testing the published address " +
          target
      );
    }

    var answered = false; // any HTTP status at all
    var statusOk = false;
    // Read before and after the status fetch: in Chrome that fetch is what
    // raises the prompt, and it waits on the answer.
    var lnaBefore = "unknown";
    var lna = "unknown";
    function knownLna(state) {
      return LOCAL_NETWORK[state] ? state : "unknown";
    }
    return localNetworkState(env.permissions)
      .then(function (state) {
        lnaBefore = knownLna(state);
        return checkGet(env, target + "/larry/status");
      })
      .then(function (r) {
        return localNetworkState(env.permissions).then(function (state) {
          lna = knownLna(state);
          return r;
        });
      })
      .then(function (r) {
        answered = r.status > 0;
        statusOk = !!r.ok;
        if (r.ok) {
          add(
            "Cockpit status",
            "pass",
            "HTTP " +
              r.status +
              " in " +
              r.ms +
              " ms, Larry " +
              (r.body.state || "state unknown")
          );
        } else {
          add(
            "Cockpit status",
            "fail",
            checkFailText(r, env.timeoutMs) +
              (r.kind === "timeout" && lnaBefore === "prompt"
                ? ", or the browser's Local network access prompt was left unanswered"
                : "")
          );
        }
        // The request got through, so a permission not granted broke nothing.
        var lnaRow =
          answered && (lna === "denied" || lna === "prompt")
            ? [
                "info",
                (lna === "denied" ? "denied" : "not decided yet") +
                  ", but the Cockpit answered, so it is not in the way here",
              ]
            : LOCAL_NETWORK[lna];
        add(
          "Local network access",
          lnaRow[0],
          lnaRow[1] +
            (lnaBefore !== lna && lnaBefore !== "unknown"
              ? " (was " + lnaBefore + " before this check's request)"
              : "")
        );
        if (!answered) {
          add("Page chat", "info", "skipped: the Cockpit did not answer");
          return;
        }
        return checkGet(
          env,
          target +
            "/page-chat?page=" +
            encodeURIComponent(env.page) +
            aliasQuery(env.aliases)
        ).then(function (c) {
          if (c.ok) {
            var n = (c.body.messages || []).length;
            add(
              "Page chat",
              "pass",
              "HTTP " +
                c.status +
                " in " +
                c.ms +
                " ms, " +
                (c.body.thread || n
                  ? n +
                    " message" +
                    (n === 1 ? "" : "s") +
                    " on this page's thread"
                  : "no thread for this page yet")
            );
          } else if (c.status === 404) {
            add("Page chat", "fail", "HTTP 404: this Cockpit has no page chat");
          } else {
            add("Page chat", "fail", checkFailText(c, env.timeoutMs));
          }
        });
      })
      .then(function () {
        add("Page origin", "info", env.pageOrigin);
        var st = env.storage;
        if (!st || typeof st.persisted !== "function") return "unknown";
        return Promise.resolve(st.persisted()).then(
          function (p) {
            return p
              ? "persistent"
              : "not persistent (the browser may clear the saved address)";
          },
          function () {
            return "unknown";
          }
        );
      })
      .then(function (storage) {
        add("Storage", "info", storage);
        add("Browser", "info", env.userAgent || "unknown");
        return {
          steps: steps,
          cockpit: target,
          answered: answered,
          statusOk: statusOk,
        };
      });
  }

  var CHECK_MARK = { pass: "✓", fail: "✗", info: "·" };

  // The report Copy and Send carry: when, then one line per step. Never
  // message text, the token or the buffer, so it is safe to paste anywhere.
  // `polls`, the chat's recent poll log (oldest first), is added when given.
  function connectionReport(result, at, polls) {
    var lines = ["Connection check, " + at].concat(
      result.steps.map(function (s) {
        return (CHECK_MARK[s.status] || "·") + " " + s.name + ": " + s.detail;
      })
    );
    if (polls && polls.length)
      lines = lines
        .concat(["Recent page-chat polls (oldest first):"])
        .concat(polls.map(chatPollLogLine));
    return lines.join("\n");
  }

  // ------------------------------------------------- talk while pointing
  // Pure pieces of TALK WHILE POINTING (see the header), on
  // window.blogAnnotate for the tests. The browser resolves what the
  // pointer is over, since the Cockpit only ever sees the trace.
  var TALK_MAX_MS = 5 * 60 * 1000; // a recording stops itself here
  var TALK_TIMEOUT_MS = 90000; // the Cockpit transcribes before it answers
  // The live words may join this long after the recording began and still be
  // played all of it, which leaves them that far behind his voice.
  var TALK_BEHIND_MS = 2500;
  var TALK_LEAD_MS = 100; // the client's own start, once asked to listen
  var TALK_QUIET_MS = 3000; // this long with no sound at all is worth saying
  var TALK_GAIN = 4.2; // loudness to bar width, as the Cockpit's meters
  var TALK_MOVE_MS = 250; // a move on the same word is kept this often
  var TALK_MAX_SAMPLES = 4000;
  var TALK_MAX_TARGETS = 2000;
  var TALK_BLOCKS =
    "p,li,dt,dd,h1,h2,h3,h4,h5,h6,pre,blockquote,figure,img,svg,video," +
    "canvas,td,th,table";
  var TALK_CHROME = '[id^="blog-annot-"],#dev-info-banner';
  var TALK_INLINE =
    /^(A|ABBR|B|CODE|EM|I|KBD|MARK|S|SMALL|SPAN|STRONG|SUB|SUP|U)$/;
  var TALK_WORD = /[^\s.,;:!?()"“”[\]{}<>]/;

  // The block an element sits in, or null on the tool's own UI, the local
  // dev banner, and anything that is not inside one (margins).
  function talkBlock(el) {
    if (el && el.nodeType !== 1) el = el.parentElement;
    if (!el || !el.closest) return null;
    if (el.closest(TALK_CHROME)) return null;
    var block = el.closest(TALK_BLOCKS);
    if (block) return block;
    // a page built of divs (an explainer's cards): the nearest element,
    // past inline ones, that holds text of its own
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n === document.body || n === document.documentElement) break;
      if (TALK_INLINE.test(n.tagName)) continue;
      for (var c = n.firstChild; c; c = c.nextSibling)
        if (c.nodeType === 3 && /\S/.test(c.data)) return n;
    }
    return null;
  }

  function talkClean(s, cap) {
    return String(s || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, cap);
  }

  // What the agent is told a block is: tag, the nearest h1-h4 above it,
  // and its text (an image's alt, a diagram's label).
  function talkDescribe(el) {
    var tag = el.tagName.toLowerCase();
    var heading = "";
    if (!/^h[1-6]$/.test(tag)) {
      var hs = document.querySelectorAll("h1,h2,h3,h4");
      for (var i = 0; i < hs.length; i++) {
        if (hs[i].compareDocumentPosition(el) & 4) heading = hs[i];
        else break;
      }
      heading = heading ? talkClean(heading.textContent, 200) : "";
    }
    var quote;
    if (tag === "img")
      quote =
        el.getAttribute("alt") ||
        el.getAttribute("title") ||
        (TRANSPORT
          ? ""
          : String(el.getAttribute("src") || "")
              .split("/")
              .pop());
    else if (tag === "svg")
      quote =
        el.getAttribute("aria-label") ||
        (el.querySelector("title") || {}).textContent ||
        el.textContent;
    else quote = el.textContent;
    var out = { tag: tag, heading: heading, quote: talkClean(quote, 160) };
    // On any page of the web an id or a file name can be someone's account.
    if (el.id && !TRANSPORT) out.id = talkClean(el.id, 100);
    return out;
  }

  // The word under (x, y), or "" when there is none or it is not in the
  // block the pointer is over (caret APIs snap to the nearest text).
  function talkWordAt(x, y, el) {
    if (x === null || x === undefined) return "";
    var node, off;
    try {
      if (document.caretPositionFromPoint) {
        var cp = document.caretPositionFromPoint(x, y);
        if (!cp) return "";
        node = cp.offsetNode;
        off = cp.offset;
      } else if (document.caretRangeFromPoint) {
        var r = document.caretRangeFromPoint(x, y);
        if (!r) return "";
        node = r.startContainer;
        off = r.startOffset;
      } else return "";
    } catch (e) {
      return "";
    }
    if (!node || node.nodeType !== 3) return "";
    var block = talkBlock(node);
    if (!block || block !== talkBlock(el)) return "";
    var text = node.data;
    var a = off;
    var b = off;
    while (a > 0 && TALK_WORD.test(text[a - 1])) a--;
    while (b < text.length && TALK_WORD.test(text[b])) b++;
    return text.slice(a, b).slice(0, 60);
  }

  // The trace one recording builds: `targets` (each block once) and
  // `samples` ({t, k, p, x, y, i, w}: ms since the recorder started, kind,
  // pointer type, viewport point, target index or null, word). A move or
  // scroll that changes neither target nor word is dropped within
  // TALK_MOVE_MS: the target in force is the last sample's either way.
  function pointTrace() {
    var els = [];
    var targets = [];
    var samples = [];
    var last = null;
    return {
      targets: targets,
      samples: samples,
      elementOf: function (i) {
        return i === null || i === undefined ? null : els[i];
      },
      add: function (k, p, x, y, t, el, w) {
        if (samples.length >= TALK_MAX_SAMPLES) return null;
        var b = talkBlock(el);
        var i = b ? els.indexOf(b) : -1;
        if (b && i < 0 && targets.length < TALK_MAX_TARGETS) {
          i = els.push(b) - 1;
          targets.push(talkDescribe(b));
        }
        i = i < 0 ? null : i;
        w = w || "";
        if (
          (k === "move" || k === "hover" || k === "scroll") &&
          last &&
          last.i === i &&
          last.w === w &&
          t - last.t < TALK_MOVE_MS
        )
          return null;
        var s = { t: Math.round(t), k: k, p: p || "", i: i, w: w };
        if (x !== null && x !== undefined) {
          s.x = Math.round(x);
          s.y = Math.round(y);
        }
        samples.push(s);
        last = s;
        return s;
      },
    };
  }

  // ---------------------------------------------------------------- flag
  // Read the query string first so ?annotate=1 can turn the tool on for a
  // browser that has never had it, and ?annotate=0 can turn it off again.
  function readQueryFlag() {
    try {
      var v = new URLSearchParams(window.location.search).get("annotate");
      if (v === null) return null;
      return v === "1" || v === "true" || v === "on";
    } catch (e) {
      return null;
    }
  }

  function enabled() {
    if (OWN_WAY) return true;
    try {
      return store().getItem(FLAG_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setEnabled(on) {
    if (OWN_WAY) return;
    try {
      if (on) store().setItem(FLAG_KEY, "1");
      else store().removeItem(FLAG_KEY);
    } catch (e) {
      /* private mode: nothing we can do */
    }
  }

  function lsGet(k) {
    try {
      return store().getItem(k);
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      store().setItem(k, v);
    } catch (e) {
      /* private mode */
    }
  }

  // See OWNER vs READER. TOGGLE_SEEN_KEY is written on the first toggle
  // click, so a flag set before the toggle existed (only the owner could)
  // still counts, and one set by a reader's click does not.
  var OWNER_KEY = "blogAnnotateOwner";
  var TOGGLE_SEEN_KEY = "blogAnnotateToggleSeen";
  function owner() {
    if (OWN_WAY) return true;
    var h = String(window.location.hostname || "").toLowerCase();
    return (
      lsGet(OWNER_KEY) === "1" ||
      (enabled() && lsGet(TOGGLE_SEEN_KEY) === null) ||
      !!lsGet(TOKEN_KEY) ||
      !!savedCockpit() ||
      h === "localhost" ||
      /\.ts\.net$/.test(h)
    );
  }

  var q = OWN_WAY ? null : readQueryFlag();
  if (q === true) lsSet(OWNER_KEY, "1");
  if (q !== null) setEnabled(q);

  // ------------------------------------------------- saved Cockpit address
  // See SEND TO LARRY. One validator for the prompt, the fragment and every
  // read: an https origin on a tailnet name or localhost, origin only.
  function cockpitOrigin(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (s.indexOf("://") < 0) s = "https://" + s;
    var u;
    try {
      u = new URL(s);
    } catch (e) {
      return "";
    }
    var h = u.hostname.toLowerCase();
    if (u.protocol !== "https:") return "";
    if (h !== "localhost" && !/\.ts\.net$/.test(h)) return "";
    return u.origin;
  }

  function savedCockpit() {
    try {
      return cockpitOrigin(store().getItem(COCKPIT_KEY));
    } catch (e) {
      return "";
    }
  }

  function saveCockpit(origin) {
    try {
      store().setItem(COCKPIT_KEY, origin);
    } catch (e) {
      /* private mode: used for this page load only */
    }
  }

  // Ask before saving an address that came from a link. A <dialog> and not
  // window.confirm, whose default button is OK: here No has the focus, and
  // Escape is No. Yes saves and reloads, so everything built since the page
  // opened starts again with the address, as after pairing.
  function askCockpit(origin, prev) {
    var dlg = document.createElement("dialog");
    dlg.id = "blog-annot-ask";
    dlg.setAttribute("aria-labelledby", "blog-annot-ask-title");
    dlg.style.cssText =
      "box-sizing:border-box;width:calc(100vw - 32px);max-width:440px;padding:16px;" +
      "border:0;border-radius:12px;text-align:left;font:15px/1.45 system-ui,sans-serif;" +
      "background:var(--annot-bg,#fff);color:var(--annot-fg,#111)";
    var button =
      "min-height:44px;padding:8px 16px;border:0;border-radius:8px;cursor:pointer;" +
      "font:600 14px/1.2 system-ui,sans-serif;";
    dlg.innerHTML =
      '<strong id="blog-annot-ask-title">Connect this browser to this address?</strong>' +
      '<p id="blog-annot-ask-origin" style="margin:10px 0;font-weight:600;overflow-wrap:anywhere"></p>' +
      '<p id="blog-annot-ask-why" style="margin:0 0 14px;overflow-wrap:anywhere"></p>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
      '<button type="button" id="blog-annot-ask-yes" style="' +
      button +
      'background:var(--annot-soft,#e9ecef);color:var(--annot-fg,#212529)">Yes, connect</button>' +
      '<button type="button" id="blog-annot-ask-no" autofocus style="' +
      button +
      'background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff)">No</button></div>';
    put(dlg);
    var by = function (id) {
      return dlg.querySelector("#blog-annot-ask-" + id);
    };
    by("origin").textContent = origin;
    by("why").textContent =
      "Your comments, chat and Talk recordings on this site would go there" +
      (prev ? " instead of " + prev : "") +
      ". The link you opened asked for this: say yes only if it is your own Cockpit.";
    var no = function () {
      dlg.remove();
    };
    dlg.addEventListener("cancel", no);
    by("no").addEventListener("click", no);
    by("yes").addEventListener("click", function () {
      dlg.remove();
      saveCockpit(origin);
      window.location.reload();
    });
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute("open", "");
    by("no").focus();
  }

  // #larry-cockpit=<origin> offers the address and strips itself. A fragment
  // never reaches a server log. It always asks first: anyone can own a
  // tailnet name, so a link alone must never decide where the notes go.
  (function readCockpitFragment() {
    var hash = String(window.location.hash || "");
    var prefix = "#larry-cockpit=";
    if (OWN_WAY || hash.indexOf(prefix) !== 0) return;
    var raw = hash.slice(prefix.length);
    try {
      raw = decodeURIComponent(raw);
    } catch (e) {
      /* keep it raw; the validator rejects junk */
    }
    try {
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    } catch (e) {
      /* the address is still read; the hash just stays visible */
    }
    // A reader's browser is not even asked.
    if (!owner()) return;
    var origin = cockpitOrigin(raw);
    if (!origin) {
      // Fixed text, never the link's.
      if (enabled())
        window.alert("That is not a Cockpit address, so nothing was saved.");
      return;
    }
    var prev = savedCockpit();
    if (prev === origin) return;
    whenBody(function () {
      askCockpit(origin, prev);
    });
  })();

  // The keyboard toggle is the only listener a normal reader ever pays for.
  // It is a single keydown handler; cost is indistinguishable from zero.
  listen("keydown", function (e) {
    var key = e.key || "";
    if (OWN_WAY) return;
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && key.toLowerCase() === "a") {
      e.preventDefault();
      lsSet(OWNER_KEY, "1");
      var next = !enabled();
      setEnabled(next);
      window.location.reload();
    }
  });

  // Live on/off for the dev banner's Comments button (src/dev-info.ts):
  // no reload, so an open "Diff vs main" view survives the toggle. The UI is
  // built on first enable; turning off hides it and makes the handlers inert.
  var live = false;
  var started = false;
  var stop = null; // set by start(): closes the bubble and any open card
  var drawMarks = null; // set by start(): see ON THE PAGE
  var tools = null; // set by start(): see FOR TOOLS
  var offerAt = null; // set by start(): the bubble for a whole element
  var keepWords = null; // set by start(): false when some could not be kept
  // Builds the notes' code on first use, without turning Comments on.
  function withTools(name) {
    return function (a, b) {
      if (!started) {
        started = true;
        cover().classList.toggle("blog-annot-off", !live);
        start();
      }
      return tools[name](a, b);
    };
  }
  var api = {
    settingsVersion: SETTINGS_VERSION,
    chatFollowsPage: true, // the chat and Talk go by page() (see SETTINGS)
    enabled: function () {
      return live;
    },
    INTENTS: INTENTS,
    ENTER_SAVE_MS: ENTER_SAVE_MS,
    noteEnterStep: noteEnterStep,
    enterOpensComposer: enterOpensComposer,
    DOUBLE_PRESS_MS: DOUBLE_PRESS_MS,
    DOUBLE_PRESS_PX: DOUBLE_PRESS_PX,
    isDoublePress: isDoublePress,
    prsTouchingPath: prsTouchingPath,
    pageSource: pageSource,
    cockpitOrigin: cockpitOrigin,
    connectionCheck: connectionCheck,
    connectionReport: connectionReport,
    chatPollDelay: chatPollDelay,
    chatFailLine: chatFailLine,
    chatPollLogLine: chatPollLogLine,
    pointTrace: pointTrace,
    talkDescribe: talkDescribe,
    talkWordAt: talkWordAt,
    set: function (on) {
      live = !!on;
      setEnabled(live);
      cover().classList.toggle("blog-annot-off", !live);
      renderBar();
      if (live && !started) {
        started = true;
        whenBody(start);
      } else if (live && api.refreshLarry) {
        api.refreshLarry();
      }
      if (!live && stop) stop();
      if (drawMarks) drawMarks();
    },
    // See FOR A LOADER THAT IS NOT A PAGE. Leaves the saved on/off alone.
    close: function () {
      if (closed) return { ok: true };
      if (keepWords && !keepWords())
        return {
          error:
            "Not closed: something here is not saved or sent yet, and this " +
            "browser can't store it. Send it, copy it or discard it first.",
        };
      live = false;
      if (stop) stop();
      closed = true;
      undo.forEach(function (fn) {
        fn();
      });
      // Off the page but not gone: an answer still on its way finds them.
      if (ROOT) home.remove();
      else {
        home = document.createElement("div");
        parts.forEach(function (el) {
          home.appendChild(el);
        });
        document.documentElement.classList.remove("blog-annot-off");
      }
      if (window.blogAnnotate === api) delete window.blogAnnotate;
      return { ok: true };
    },
    // The bubble for `target` ({kind, quote}) at page coordinates (x, y), for
    // what no tap or selection reaches: a map's long press.
    offer: function (target, x, y) {
      if (offerAt) offerAt(target, x, y);
    },
    comments: {
      version: 1,
      list: withTools("list"),
      add: withTools("add"),
      edit: withTools("edit"),
      remove: withTools("remove"),
      show: withTools("show"),
      send: withTools("send"),
      chat: withTools("chat"),
    },
  };
  window.blogAnnotate = api;

  function whenBody(fn) {
    if (document.body) fn();
    else
      on(document, "DOMContentLoaded", function () {
        fn();
      });
  }

  // ----------------------------------------------- toggle + source link
  // Shown to every reader; DOM only, no request. Kept out of the
  // .blog-annot-off rule so it stays visible when Comments are off.
  var bar = null;
  var GITHUB_SVG =
    '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">' +
    '<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>';

  // This page's own source file on GitHub.
  function sourceUrl() {
    var src = pageFile();
    if (!src.repo || !src.path) return "";
    return (
      "https://github.com/" +
      src.repo +
      "/blob/" +
      encodeURIComponent(src.branch || "main") +
      "/" +
      src.path.split("/").map(encodeURIComponent).join("/")
    );
  }

  function renderBar() {
    if (!bar) return;
    var t = byId("blog-annot-toggle");
    t.setAttribute("aria-pressed", String(live));
    t.title =
      (live
        ? "Comments on: select text to comment. Click to turn off."
        : "Comments off: click to comment on this page.") +
      "\n" +
      window.location.pathname;
  }

  // The header band under (x, y), or null: anything fixed or
  // sticky, or a <nav>/<header> (the blog's navbar scrolls with the page).
  function headerAt(x, y) {
    var el = document.elementFromPoint(x, y);
    var best = null; // the outermost band, so a nav inside a header counts as the header
    for (
      ;
      el && el !== document.body && el !== document.documentElement;
      el = el.parentElement
    ) {
      var pos = window.getComputedStyle(el).position;
      var band = el.tagName === "NAV" || el.tagName === "HEADER";
      if (pos !== "fixed" && pos !== "sticky" && !band) continue;
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y && r.bottom < window.innerHeight / 3)
        best = r;
    }
    return best;
  }

  // The lowest band under the box the buttons take: a tall header whose links
  // stop short of the edge still counts.
  function bandUnderBar(top) {
    var best = null;
    [24, 60, 96].forEach(function (fromRight) {
      [top + 12, top + 28].forEach(function (y) {
        var r = headerAt(window.innerWidth - fromRight, y);
        if (r && (!best || r.bottom > best.bottom)) best = r;
      });
    });
    return best;
  }

  // Top right, but under the page's own fixed headers (navbar, then the
  // dev banner below it), so the buttons never sit on a title or a link.
  function placeBar() {
    bar.style.display = "none";
    var bottom = 0;
    for (var i = 0, r; i < 3 && (r = bandUnderBar(bottom)); i++)
      bottom = r.bottom;
    bar.style.display = "";
    bar.style.top = bottom ? Math.round(bottom + 6) + "px" : "";
  }

  function mountBar() {
    if (bar || !document.body) return;
    var css = [
      "#blog-annot-bar{position:fixed;z-index:99998;display:flex;gap:6px;",
      "top:calc(8px + env(safe-area-inset-top,0px));",
      "right:calc(8px + env(safe-area-inset-right,0px));opacity:.7}",
      "#blog-annot-bar:hover,#blog-annot-bar:focus-within{opacity:1}",
      "#blog-annot-bar>*{box-sizing:border-box;width:30px;height:30px;padding:0;",
      "display:inline-flex;align-items:center;justify-content:center;",
      "border-radius:50%;border:1px solid rgba(128,128,128,.45);",
      "background:rgba(128,128,128,.18);color:inherit;cursor:pointer;",
      "font:14px/1 system-ui,sans-serif;text-decoration:none;",
      "-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}",
      "#blog-annot-toggle[aria-pressed='true']{background:#0b5ed7;",
      "border-color:#0b5ed7;box-shadow:0 0 0 2px rgba(11,94,215,.35)}",
      "@media print{#blog-annot-bar{display:none}}",
      ".navbar .blog-annot-navtoggle{background:none;border:0;padding:0;",
      "font-size:22px;line-height:1;border-radius:50%;cursor:pointer}",
      ".navbar .blog-annot-navtoggle[aria-pressed='true']{background:#0b5ed7;",
      "box-shadow:0 0 0 3px #0b5ed7}",
    ].join("");
    addStyle(css, ROOT || document);
    // The blog's navbar already links this post's source on GitHub, so the
    // toggle joins the header right after that link. The floating bar is
    // only the fallback for a layout without it.
    var ghNav =
      !ROOT &&
      document.querySelector(
        '.navbar a[href*="github.com/idvorkin/idvorkin.github.io/blob/"]'
      );
    if (ghNav) {
      bar = document.createElement("button");
      bar.type = "button";
      bar.id = "blog-annot-toggle";
      bar.className = "nav-fa-icon blog-annot-navtoggle";
      bar.setAttribute("aria-label", "Comments");
      bar.textContent = "💬";
      ghNav.parentNode.insertBefore(bar, ghNav.nextSibling);
      parts.push(bar);
      bar.onclick = toggleClick;
      renderBar();
      return;
    }
    bar = document.createElement("div");
    bar.id = "blog-annot-bar";
    var href = sourceUrl();
    bar.innerHTML =
      (href
        ? '<a id="blog-annot-src" target="_blank" rel="noopener" ' +
          'aria-label="This page on GitHub" title="This page\'s source on GitHub">' +
          GITHUB_SVG +
          "</a>"
        : "") +
      '<button type="button" id="blog-annot-toggle" aria-label="Comments">💬</button>';
    if (href) bar.firstChild.href = href;
    (GIVEN.buttons || []).forEach(function (b) {
      var el = document.createElement("button");
      el.type = "button";
      el.id = b.id;
      el.setAttribute("aria-label", b.label);
      el.title = b.title || b.label;
      el.textContent = b.text;
      el.onclick = b.run;
      bar.insertBefore(el, bar.querySelector("a,#blog-annot-toggle"));
    });
    put(bar);
    placeBar();
    on(window, "resize", placeBar);
    // A page's own scripts may add its header after this one runs.
    if (document.readyState !== "complete")
      on(window, "load", placeBar);
    var again = setTimeout(placeBar, 1500);
    undo.push(function () {
      clearTimeout(again);
    });
    byId("blog-annot-toggle").onclick = toggleClick;
    renderBar();
  }

  function toggleClick() {
    if (owner()) lsSet(OWNER_KEY, "1");
    lsSet(TOGGLE_SEEN_KEY, "1");
    window.blogAnnotate.set(!live);
  }
  if (!OWN_WAY) whenBody(mountBar);

  if (enabled()) window.blogAnnotate.set(true); // <-- readers stop here
  return;

  function start() {
    // --------------------------------------------------------- page identity
    // Asked each time: a page with a `page` setting changes in place.
    function permalink() {
      if (GIVEN.page) return GIVEN.page().permalink;
      return meta().permalink || window.location.pathname;
    }
    function title() {
      return (
        (GIVEN.page && GIVEN.page().title) || meta().title || document.title
      );
    }
    function onPage(a) {
      var here = permalink();
      // A transport's storage may hold several sites' notes.
      if (TRANSPORT && a.origin && a.origin !== ORIGIN) return false;
      return (a.permalink || here) === here;
    }
    // Scheme + host + port of the server actually being read. `location.host`
    // carries the port, so a non-standard preview port survives. A handful of
    // older mobile browsers ship no `location.origin`; rebuild it there.
    var ORIGIN =
      window.location.origin ||
      window.location.protocol + "//" + window.location.host;
    var SITE_URL = (meta().siteUrl || "").replace(/\/$/, "");
    // A transport is told only the page's address and title.
    var SRC = TRANSPORT ? { repo: "", path: "", branch: "" } : pageFile();
    var ON_BLOG = SRC.repo === BLOG_REPO;
    var ALIASES = aliasPaths(meta().aliases);
    // The Cockpit (see SEND TO LARRY): on this same host for a tailnet or
    // localhost page, else the saved address, else "" until a Send asks.
    var HOST = String(window.location.hostname || "").toLowerCase();
    var SAME_HOST = OWN_WAY || HOST === "localhost" || /\.ts\.net$/.test(HOST);
    var LARRY = OWN_WAY
      ? ORIGIN // only says there is one: neither way fetches from it
      : SAME_HOST
        ? "https://" + HOST
        : savedCockpit();

    // ------------------------------------------------------------- storage
    function loadBuffer() {
      return loadNotes(BUF_KEY);
    }
    // What Review shows and Send sends. A page's own script goes by the whole
    // site; a transport is asked for the page in front, so by that alone.
    function toSend() {
      return TRANSPORT ? loadBuffer().filter(onPage) : loadBuffer();
    }
    function loadNotes(key) {
      try {
        var raw = store().getItem(key);
        if (!raw) return [];
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    function saveNotes(key, list) {
      try {
        store().setItem(key, JSON.stringify(list));
        return true;
      } catch (e) {
        return false;
      }
    }

    function saveBuffer(list, quiet) {
      var ok = saveNotes(BUF_KEY, list);
      if (!ok && !quiet)
        alert("Could not save annotation (localStorage full or blocked).");
      return ok;
    }

    // Takes `gone` off the list, but for one edited since it was read there.
    function dropNotes(gone) {
      return saveBuffer(
        loadBuffer().filter(function (b) {
          return !gone.some(function (a) {
            return noteKey(a) === noteKey(b) && a.edited === b.edited;
          });
        })
      );
    }

    // ---------------------------------------- see NOTHING TYPED IS LOST
    // One entry per key, so two tabs never write over each other's words.
    var inMemory = {}; // what the storage refused, while the page is open
    var NO_ROOM =
      "This browser can't store it (full or blocked), so your words last only while this page is open.";
    function kept(key) {
      if (inMemory[key]) return inMemory[key];
      try {
        return JSON.parse(store().getItem(key));
      } catch (e) {
        return null;
      }
    }
    // null forgets. False when it is kept in memory only.
    function keep(key, value) {
      delete inMemory[key];
      try {
        if (value) store().setItem(key, JSON.stringify(value));
        else store().removeItem(key);
        return true;
      } catch (e) {
        if (!value) return true;
        inMemory[key] = value;
        on(window, "beforeunload", askToStay);
        return false;
      }
    }
    function keptUnder(prefix) {
      var keys = Object.keys(inMemory);
      try {
        for (var i = 0; i < store().length; i++)
          if (!inMemory[store().key(i)]) keys.push(store().key(i));
      } catch (e) {
        /* blocked: only what is in memory */
      }
      return keys
        .filter(function (key) {
          return key.indexOf(prefix) === 0;
        })
        .map(function (key) {
          return Object.assign({}, kept(key), { key: key });
        });
    }
    // Leaving would lose something: words not stored, or a recording.
    function askToStay(e) {
      if (!Object.keys(inMemory).length && !talk && !talkPending && !talkOut.length)
        return;
      e.preventDefault();
      e.returnValue = "";
    }
    // This page's unfinished notes.
    function drafts() {
      return keptUnder(DRAFT_KEY).filter(function (d) {
        return d.sel && onPage(d);
      });
    }
    // Some keyboards' dictation tells of its last words late or not at all, so
    // the open boxes are read once more as the page goes away.
    var rememberNote = null; // set while the note box is open
    function rememberAll() {
      if (rememberNote) rememberNote();
      chatRemember();
      talkRemember();
    }
    keepWords = function () {
      rememberAll();
      // there may be room by now for what was refused before
      Object.keys(inMemory).forEach(function (key) {
        keep(key, inMemory[key]);
      });
      return !Object.keys(inMemory).length && !talk && !talkPending && !talkOut.length;
    };
    on(document, "visibilitychange", function () {
      if (document.hidden) rememberAll();
    });
    on(window, "pagehide", rememberAll);
    // The Cockpit's text box, where a page runs it. A loader never has it: there
    // the name can only be an element's id, and calling that would stop a Send.
    function pageBox() {
      return TRANSPORT ? null : window.TextBox;
    }
    // True when `go` will be called once the last words are in `field`.
    function waitsForWords(field, go) {
      var box = pageBox();
      return !!(box && box.holdSend && box.holdSend(field, go));
    }

    function without(list, a) {
      return list.filter(function (b) {
        return noteKey(b) !== noteKey(a);
      });
    }

    // Written where it goes before it leaves where it was, so a full storage
    // loses no note.
    function putNote(a, key) {
      return saveNotes(key, without(loadNotes(key), a).concat([a]));
    }
    function moveNote(a, from, to) {
      if (!putNote(a, to)) return false;
      saveNotes(from, without(loadNotes(from), a));
      return true;
    }

    // ------------------------------------------------------------- selector
    // Build the W3C TextQuoteSelector triple: exact quote plus ~30 chars of
    // surrounding text. This is what lets the CLI find the same spot in the
    // markdown source even though the rendered HTML differs from it.
    //
    // We walk the *text* of the article container rather than the DOM so the
    // prefix/suffix cross element boundaries the way a reader perceives them.
    function articleRoot() {
      return (
        document.getElementById("content-holder") ||
        document.getElementById("main-content") ||
        document.querySelector("main") ||
        document.querySelector("article") ||
        document.body
      );
    }

    function selectorFromRange(range) {
      var root = articleRoot();
      var diffView = document.getElementById("rich-diff-view");
      if (
        diffView &&
        (diffView.contains(range.startContainer) ||
          diffView.contains(range.endContainer))
      ) {
        // The article is hidden behind the rendered diff. Anchor against the
        // real article text, not the diff markup (see DIFF VIEW above).
        var fn = window.blogAnnotateDiffSelector;
        return fn ? fn(range, diffView, root, CTX) : null;
      }
      var quote = range.toString();
      if (!quote.trim()) return null;

      var prefix = "";
      var suffix = "";
      try {
        var pre = range.cloneRange();
        pre.selectNodeContents(root);
        pre.setEnd(range.startContainer, range.startOffset);
        var preText = pre.toString();
        prefix = preText.slice(Math.max(0, preText.length - CTX));

        var post = range.cloneRange();
        post.selectNodeContents(root);
        post.setStart(range.endContainer, range.endOffset);
        suffix = post.toString().slice(0, CTX);
      } catch (e) {
        // Selection escaped the article root (e.g. started in the sidebar).
        // A bare quote still locates most of the time; the CLI reports the
        // ones it can't find rather than guessing.
      }

      return Object.assign(
        { quote: quote, prefix: prefix, suffix: suffix },
        placeOf(range, quote)
      );
    }

    // See PLACE. Which of the quote's matches this is, and the element it is in.
    function placeOf(range, quote) {
      var out = { selector: selectorOf(range.commonAncestorContainer) };
      var page = shownText();
      var hits = findHits(page.text, quote);
      if (hits.length < 2) return out;
      out.matches = hits.length;
      for (var i = 0, n = 0; i < hits.length; i++) {
        while (
          page.pieces[n + 1] &&
          page.pieces[n + 1].at <= hits[i][0]
        )
          n++;
        // the first one that does not begin before the selection does
        if (
          range.comparePoint(
            page.pieces[n].node,
            hits[i][0] - page.pieces[n].at
          ) >= 0
        ) {
          out.match = i + 1;
          break;
        }
      }
      return out;
    }

    // The shortest path of tag names and counts that finds only this element,
    // or "": the Cockpit takes nothing else, and no more than 400 characters.
    function selectorOf(node) {
      var el = node.nodeType === 1 ? node : node.parentElement;
      var path = "";
      for (; el; el = el.parentElement) {
        var tag = el.localName;
        var same = [].filter.call(
          el.parentElement ? el.parentElement.children : [],
          function (c) {
            return c.localName === tag;
          }
        );
        if (!/^[a-z][a-z0-9-]*$/.test(tag)) return ""; // CSS can't say it as it is
        if (same.length > 1)
          tag += ":nth-of-type(" + (same.indexOf(el) + 1) + ")";
        path = tag + (path && " > " + path);
        if (document.querySelectorAll(path).length === 1) break;
      }
      return path.length > 400 ? "" : path;
    }

    // ------------------------------------------------------- page versioning
    // FNV-1a, 32-bit. Not a security hash — a cheap, synchronous, stable
    // fingerprint so "did this page change since I annotated it?" is answerable
    // without refetching. crypto.subtle would work too but is async for no gain.
    function fnv1a(str) {
      var h = 0x811c9dc5;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
      }
      return ("0000000" + h.toString(16)).slice(-8);
    }

    // innerText of a display:none element is its raw textContent, so while the
    // diff view hides the article the digest would silently change. Measure it
    // as rendered: unhide for the synchronous read (no paint in between).
    // The tool's own UI is hidden for it too: on a page with no article
    // element the root is the whole body.
    function articleText(root) {
      var html = cover().classList;
      var hidden = root.style && root.style.display === "none";
      var off = html.contains("blog-annot-off");
      if (hidden) root.style.display = "";
      html.add("blog-annot-off");
      var text = root.innerText || root.textContent || "";
      if (!off) html.remove("blog-annot-off");
      if (hidden) root.style.display = "none";
      return text;
    }

    function pageVersion() {
      var text = articleText(articleRoot()).replace(/\s+/g, " ").trim();
      return {
        url: ORIGIN + window.location.pathname,
        capturedAt: new Date().toISOString(),
        // Site deploy time, from GitHub Pages' Last-Modified header. Coarse
        // (same for every page on the site) but genuine — see the header note.
        lastModified: document.lastModified || "",
        contentLength: text.length,
        contentDigest: fnv1a(text),
      };
    }

    // ------------------------------------------------------------------ UI
    // Inline, in the text's own colour.
    var ICONS = {
      more: '<g fill="currentColor"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></g>',
      chat: '<path d="M4 5h16v12h-9l-5 4v-4H4z"/>',
      larry: '<path d="M4 4h16v13h-9l-5 4v-4H4zM8.5 9.5v2M12 7.5v6M15.5 9.5v2"/>',
      mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
      send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
      again: '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 3v5.5h-5.5"/>',
      list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
      check: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
      link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l1-1"/>',
      pr: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M6 7.5v9M18 16.5V9a4 4 0 0 0-4-4h-3"/>',
      trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
      stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    };
    function icon(name) {
      return (
        '<svg class="ba-svg" viewBox="0 0 24 24" aria-hidden="true">' +
        ICONS[name] +
        "</svg>"
      );
    }
    // A button that is an icon where there is little room: `ba-w` is its name.
    function iconButton(attrs, name, text) {
      return (
        '<button type="button" ' + attrs + ' aria-label="' + text +
        '">' + icon(name) + '<span class="ba-w">' + text + "</span></button>"
      );
    }
    // `say`: the words tell more than the icon does, so they show.
    function setWords(el, text, say) {
      var w = el.querySelector(".ba-w");
      if (w.textContent !== text) w.textContent = text;
      el.setAttribute("aria-label", text);
      if (say) el.setAttribute("data-say", "");
      else el.removeAttribute("data-say");
    }
    var PHONE = "@media (max-width:899px),(max-height:480px)";
    // Where a .ba-ico is only its icon: [at-rule and brace, selector]
    var ICON_ONLY = [
      [PHONE + "{", "#blog-annot-pill .ba-ico"],
      ["", "#blog-annot-pill.ba-one .ba-ico"],
      ["", "#blog-annot-talkbox .ba-ico"],
    ];
    // Where the bar is icons with a menu above: [at-rule and brace, selector]
    var MENU = [
      [PHONE + "{", "#blog-annot-pill"],
      ["", "#blog-annot-pill.ba-one"],
    ];

    var css = [
      // Said outright: a page, or a loader's own element around the tool, can
      // turn selection off for all it holds.
      ":is(#blog-annot-pill,#blog-annot-talkbox,#blog-annot-modal,#blog-annot-chat,#blog-annot-pop){",
      "-webkit-user-select:text;user-select:text}",
      "#blog-annot-btn{position:absolute;z-index:99999;display:none;",
      "padding:6px 12px;min-height:0;font:600 14px/1.2 system-ui,sans-serif;",
      "color:var(--annot-accent-fg,#fff);",
      "background:var(--annot-accent,#0b5ed7);border:0;border-radius:16px;cursor:pointer;",
      "box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:manipulation}",
      "#blog-annot-pill[hidden]{display:none}",
      "#blog-annot-pill{position:fixed;right:16px;bottom:14px;z-index:99999;",
      "display:flex;gap:8px;align-items:center;padding:6px;",
      "font:600 15px/20px system-ui,sans-serif;color:#fff;background:#212529;",
      "border-radius:28px;box-shadow:0 2px 10px rgba(0,0,0,.35);",
      "flex-wrap:wrap;max-width:calc(100vw - 32px);box-sizing:border-box}",
      "#blog-annot-pill [hidden]{display:none!important}",
      "#blog-annot-rest{display:contents}",
      "#blog-annot-count{padding-left:12px}",
      "#blog-annot-prs{order:1;padding:0 12px}",
      "#blog-annot-prs a{color:#a5d8ff;display:inline-block;padding:12px 4px}",
      // Sit above the rich diff's change navigator (#rd-nav) instead of over it.
      "body:has(#rd-nav) #blog-annot-pill{bottom:70px}",
      "#blog-annot-pill button{font:inherit;display:flex;align-items:center;",
      "justify-content:center;gap:8px;min-width:44px;min-height:44px;margin:0;padding:4px 14px;",
      "border:0;border-radius:22px;cursor:pointer;touch-action:manipulation;",
      "background:#495057;color:#fff}",
      "#blog-annot-pill button:disabled{opacity:.45;cursor:default}",
      "#blog-annot-pill button:active,#blog-annot-talkbox button:active{filter:brightness(.8)}",
      ":is(#blog-annot-pill,#blog-annot-talkbox) button:focus-visible{",
      "outline:3px solid #74c0fc;outline-offset:2px}",
      "#blog-annot-pill .ba-main:enabled{",
      "background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff)}",
      "#blog-annot-pill small,#blog-annot-pill #blog-annot-more{display:none}",
      ".ba-svg{width:24px;height:24px;flex:none;fill:none;stroke:currentColor;",
      "stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}",
      // words are enough where there is room for them
      "#blog-annot-rest .ba-svg{display:none}",
      "#blog-annot-badge{position:absolute;top:-4px;right:-4px;min-width:18px;box-sizing:border-box;",
      "padding:0 4px;border-radius:9px;font-size:12px;line-height:18px;text-align:center;",
      "background:#fff;color:#212529}",
      "#blog-annot-report{display:none}",
      // A button that is only an icon keeps its name for a screen reader, and
      // shows it while held or focused from the keyboard.
      ".ba-ico{position:relative;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}",
      ICON_ONLY.map(function (at) {
        return (
          at[0] +
          at[1] +
          ":not([data-say]) .ba-w{position:absolute;width:1px;height:1px;" +
          "overflow:hidden;clip-path:inset(50%);white-space:nowrap}" +
          at[1] +
          ":not([data-say]){padding:0!important;width:44px;flex:none}" +
          at[1] +
          ":not([data-say],[aria-expanded='true']):is(.ba-named,:focus-visible)::after{content:attr(aria-label);" +
          "position:absolute;bottom:calc(100% + 8px);right:0;padding:6px 10px;border-radius:8px;" +
          "width:max-content;max-width:calc(100vw - 48px);box-sizing:border-box;text-align:left;" +
          "background:#212529;color:#fff;font:600 13px/18px system-ui,sans-serif;" +
          "box-shadow:0 0 0 1px rgba(255,255,255,.3),0 2px 8px rgba(0,0,0,.35);pointer-events:none}" +
          (at[0] ? "}" : "")
        );
      }).join(""),
      // On a phone: More and Chat as icons, and the rest in a menu above.
      // With Larry connected: one icon at any width, and everything in the menu.
      MENU.map(function (at) {
        var bar = at[1];
        var open = bar + ":has(#blog-annot-more[aria-expanded='true'])";
        var menu = bar + ".ba-menu #blog-annot-rest";
        return (
          at[0] +
          bar + " #blog-annot-more{display:flex}" +
          bar + " .ba-ico{background:none}" +
          bar + " #blog-annot-count{display:none}" +
          bar + " #blog-annot-send:disabled{display:none}" +
          menu + "," + bar + " #blog-annot-report:not(:empty){" +
          "position:absolute;right:0;bottom:calc(100% + 8px);width:max-content;" +
          "max-width:calc(100vw - 32px);box-sizing:border-box;background:#212529;color:#fff;" +
          "border-radius:16px;box-shadow:0 2px 10px rgba(0,0,0,.35)}" +
          bar + " #blog-annot-report:not(:empty){display:block;padding:12px 16px;overflow-wrap:anywhere}" +
          open + " #blog-annot-report," +
          bar + ":not(.ba-menu):has(#blog-annot-send:enabled) #blog-annot-report{display:none}" +
          menu + "{display:none;min-width:240px;padding:8px;" +
          "flex-direction:column;max-height:calc(100vh - 160px);overflow:auto}" +
          open + " #blog-annot-rest{display:flex}" +
          menu + ">:not(#blog-annot-count,#blog-annot-send:disabled){" +
          "display:flex;align-items:center;justify-content:flex-start;gap:12px;flex:none;" +
          "min-height:44px;padding:4px 12px;border-radius:8px;background:none;text-align:left}" +
          menu + " #blog-annot-prs{order:0}" +
          menu + " .ba-svg{display:block}" +
          bar + " small{display:block;font-size:13px;line-height:18px;font-weight:400;color:#ced4da}" +
          bar + " small:empty{display:none}" +
          (at[0] ? "}" : "")
        );
      }).join(""),
      // The one icon. Its menu goes over an open chat panel.
      "#blog-annot-pill.ba-one{padding:0;background:none;z-index:100000}",
      "#blog-annot-pill.ba-one #blog-annot-more.ba-ico{width:48px;height:48px;border-radius:24px;",
      "background:var(--annot-accent,#0b5ed7)}",
      "#blog-annot-pill.ba-one #blog-annot-check:disabled{opacity:1}",
      // Beside the icon, as above it is an open chat panel's text box.
      "#blog-annot-pill.ba-one #blog-annot-report:not(:empty){right:calc(100% + 8px);bottom:0;",
      "display:flex;align-items:center;min-height:48px;padding:4px 16px;max-width:calc(100vw - 100px)}",
      // Larry's state: a color, and a "!" when he can't be reached. It fills an
      // icon's place at the start of its row.
      ".ba-health{flex:none;box-sizing:border-box;width:12px;height:12px;margin:0 6px;border-radius:50%;",
      "background:#868e96}",
      ".ba-health[data-state='idle']{background:#2f9e44}",
      ".ba-health[data-state='busy']{background:#f59f00}",
      ".ba-health[data-state='down']{background:#c92a2a;width:20px;height:20px;margin:0 2px;",
      "font:700 14px/20px system-ui,sans-serif;color:#fff;text-align:center}",
      ".ba-health[data-state='down']::before{content:'!'}",
      "#blog-annot-larry-dot{position:absolute;right:-1px;bottom:-1px;margin:0!important;",
      "box-shadow:0 0 0 2px #fff}",
      "@media (prefers-color-scheme:dark){#blog-annot-pill,#blog-annot-pill.ba-menu #blog-annot-rest,",
      "#blog-annot-report{outline:1px solid #495057}}",
      "#blog-annot-talkbox{position:fixed;right:14px;bottom:14px;z-index:99999;",
      "width:420px;max-width:calc(100vw - 28px);box-sizing:border-box;padding:12px;",
      "display:flex;flex-direction:column;gap:12px;text-align:left;",
      "background:var(--annot-bg,#fff);color:var(--annot-fg,#111);border:1px solid #ced4da;",
      "border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.3);font:15px/20px system-ui,sans-serif}",
      "#blog-annot-talkbox [hidden],#blog-annot-talkbox[hidden]{display:none!important}",
      "body:has(#rd-nav) #blog-annot-talkbox{bottom:70px}",
      "body:has(#blog-annot-talkbox:not([hidden])) :is(#blog-annot-pill,#blog-annot-chat){display:none}",
      "#blog-annot-talkbox .bat-bar{display:flex;align-items:center;gap:12px;",
      "font-variant-numeric:tabular-nums}",
      "#blog-annot-talkbox .bat-level{flex:1;height:8px;border-radius:4px;overflow:hidden;",
      "background:rgba(134,142,150,.3)}",
      "#blog-annot-talkbox .bat-level i{display:block;height:100%;width:0;background:#2f9e44;",
      "transition:width .08s linear}",
      "#blog-annot-talkbox .bat-said:empty{display:none}",
      "#blog-annot-talkbox textarea{width:100%;height:92px;resize:none;padding:6px 8px;margin:0;",
      "font:17px/22px system-ui,sans-serif;border:1px solid #ced4da;border-radius:8px;",
      "background:var(--annot-bg,#fff);color:var(--annot-fg,#111);box-sizing:border-box}",
      "#blog-annot-talkbox .bat-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:flex-end}",
      "#blog-annot-talkbox button{display:flex;align-items:center;justify-content:center;gap:8px;",
      "min-width:44px;min-height:44px;margin:0;padding:4px 12px;border:1px solid #868e96;border-radius:22px;",
      "font:600 15px/20px system-ui,sans-serif;cursor:pointer;touch-action:manipulation;",
      "background:none;color:inherit}",
      // red, and dark or light enough for whatever the page puts behind it
      "#blog-annot-talkbox .bat-discard{margin-right:auto;border-color:transparent;color:#c92a2a;",
      "color:color-mix(in srgb,#e03131 65%,var(--annot-fg,#111))}",
      "#blog-annot-talkbox .bat-discard.ba-ico::after{right:auto;left:0}",
      // words in place of the icon, narrow enough that no button changes rows
      "#blog-annot-talkbox [data-say] .ba-svg{display:none}",
      "#blog-annot-talkbox .bat-discard[data-say]{width:min-content;padding:4px 0;font-size:13px;line-height:17px}",
      // two icons, twice as wide as the send arrow beside it
      "#blog-annot-talkbox .bat-row .bat-next.ba-ico{width:92px}",
      // the one filled button: go on while it records, Send once it has stopped
      "#blog-annot-talkbox[data-rec] .bat-next,#blog-annot-talkbox:not([data-rec]) .bat-send{",
      "background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff);border-color:transparent}",
      "#blog-annot-talkbox button:disabled{opacity:.45;cursor:default}",
      "@media (prefers-color-scheme:dark){#blog-annot-talkbox{background:var(--annot-bg,#1e1f22);",
      "color:var(--annot-fg,#e9ecef);border-color:#3a3d42}#blog-annot-talkbox textarea{",
      "background:var(--annot-bg,#2c2f33);color:var(--annot-fg,#e9ecef);border-color:#495057}",
      "#blog-annot-talkbox .bat-discard{color:#ff8787;",
      "color:color-mix(in srgb,#e03131 65%,var(--annot-fg,#e9ecef))}}",
      ".blog-annot-pointing{outline:2px solid rgba(224,49,49,.55)!important;",
      "outline-offset:3px;border-radius:2px}",
      "#blog-annot-modal{position:fixed;inset:0;z-index:100000;display:none;",
      "align-items:center;justify-content:center;background:rgba(0,0,0,.45);",
      "padding:16px}",
      "#blog-annot-card{width:100%;max-width:520px;box-sizing:border-box;text-align:left;",
      "background:var(--annot-bg,#fff);color:var(--annot-fg,#111);",
      "border-radius:12px;padding:16px;font:14px/1.45 system-ui,sans-serif;",
      "max-height:85vh;overflow:auto}",
      "#blog-annot-card blockquote{margin:0 0 10px;padding:8px 10px;",
      "background:var(--annot-soft,#f1f3f5);color:inherit;border-left:3px solid var(--annot-accent,#0b5ed7);font-style:italic;",
      "max-height:9em;overflow:auto}",
      "#blog-annot-card textarea{width:100%;min-height:110px;padding:8px;",
      "font:14px/1.4 system-ui,sans-serif;border:1px solid #ced4da;",
      "border-radius:8px;box-sizing:border-box;",
      "background:var(--annot-bg,#fff);color:var(--annot-fg,#111)}",
      "#blog-annot-card .blog-annot-row{display:flex;gap:8px;justify-content:flex-end;",
      "margin-top:10px;flex-wrap:wrap;align-items:center}",
      "#blog-annot-card button{padding:8px 14px;border:0;border-radius:8px;",
      "font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}",
      "#blog-annot-card .blog-annot-primary{background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff)}",
      "#blog-annot-card .blog-annot-ghost{background:var(--annot-soft,#e9ecef);color:var(--annot-fg,#212529)}",
      // The note box is the quote, the words and Send. Its × is for a finger,
      // which has no Escape and little room beside the card.
      "#blog-annot-card #blog-annot-cancel{display:none}",
      "@media (any-pointer:coarse){#blog-annot-card #blog-annot-send-one{min-height:44px;padding:8px 24px}",
      "#blog-annot-card #blog-annot-cancel{display:block;float:right;width:44px;height:44px;",
      "margin:-12px -12px 0 4px;padding:0;background:none;color:inherit;font-size:24px;line-height:44px}}",
      "#blog-annot-card button:disabled{opacity:.45;cursor:default}",
      "#blog-annot-list{margin:10px 0 0;padding:0;list-style:none;",
      "font-size:13px}",
      "#blog-annot-card li{padding:6px 0;border-top:1px solid #e9ecef}",
      ".blog-annot-fold{margin-top:10px;font-size:13px}",
      ".blog-annot-fold summary{cursor:pointer;font-weight:600;padding:6px 0}",
      ".blog-annot-fold ul{margin:0;padding:0;list-style:none}",
      "#blog-annot-card .blog-annot-fold button{padding:5px 10px;margin:6px 6px 0 0}",
      "#blog-annot-said{margin-top:6px;font-size:13px;color:inherit}",
      "#blog-annot-said:empty{display:none}",
      "#blog-annot-note{margin-top:10px;font-size:12px;color:#495057;",
      "word-break:break-all}",
      "#blog-annot-chat{position:fixed;right:14px;bottom:80px;z-index:99999;",
      "width:360px;max-width:calc(100vw - 28px);max-height:min(60vh,480px);",
      "display:flex;flex-direction:column;box-sizing:border-box;background:#fff;",
      "color:#111;border:1px solid #dee2e6;border-radius:12px;text-align:left;",
      "box-shadow:0 4px 18px rgba(0,0,0,.25);font:14px/1.4 system-ui,sans-serif}",
      "#blog-annot-chat[hidden]{display:none}",
      "#blog-annot-chat .bac-head{display:flex;align-items:center;",
      "justify-content:space-between;padding:8px 12px;border-bottom:1px solid #dee2e6}",
      "#blog-annot-chat .bac-head button{border:0;background:none;color:inherit;",
      "font-size:20px;line-height:1;cursor:pointer;padding:0 4px}",
      "#blog-annot-chat-log{flex:1;overflow-y:auto;padding:8px 12px;min-height:60px;",
      "display:flex;flex-direction:column;gap:6px}",
      "#blog-annot-chat-log:empty::before{content:'Larry answers here and on this page\\'s Cockpit thread.';",
      "color:#868e96;font-size:12px}",
      "#blog-annot-chat .bac-msg{max-width:85%;padding:6px 10px;border-radius:12px;",
      "white-space:pre-wrap;overflow-wrap:anywhere}",
      "#blog-annot-chat .bac-msg[data-who='igor']{align-self:flex-end;background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff)}",
      "#blog-annot-chat .bac-msg[data-who='larry']{align-self:flex-start;background:#f1f3f5;color:#111}",
      "#blog-annot-chat .bac-msg[data-state='sending']{opacity:.6}",
      "#blog-annot-chat .bac-msg[data-state='unsent']{background:#fff3bf;color:#212529}",
      "#blog-annot-chat .bac-unsent{display:flex;gap:6px;align-items:center;",
      "margin-top:4px;font-size:12px;font-weight:600}",
      "#blog-annot-chat .bac-unsent button{min-height:40px;padding:6px 12px;border:0;",
      "border-radius:8px;background:#495057;color:#fff;font:inherit;cursor:pointer}",
      "#blog-annot-chat .bac-msg[data-mark]::after{content:attr(data-mark);display:block;",
      "text-align:right;font-size:11px;line-height:1;margin-top:3px}",
      "#blog-annot-chat .bac-day{display:flex;align-items:center;gap:8px;",
      "color:#868e96;font-size:10px}",
      "#blog-annot-chat .bac-day::before,#blog-annot-chat .bac-day::after{",
      "content:'';flex:1;border-top:1px solid #dee2e6}",
      "#blog-annot-chat-status{padding:0 12px 4px;font-size:12px;color:#868e96}",
      "#blog-annot-chat-status:empty{display:none}",
      "#blog-annot-chat-connect{align-self:flex-start;margin:0 12px 6px;",
      "padding:6px 12px;border:0;border-radius:8px;background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff);",
      "font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}",
      ":is(#blog-annot-chat-connect,#blog-annot-chat-copy)[hidden]{display:none}",
      "#blog-annot-chat .bac-row{display:flex;gap:6px;padding:8px 12px;",
      "border-top:1px solid #dee2e6}",
      "#blog-annot-chat textarea{flex:1;min-width:0;resize:none;padding:6px 8px;",
      "font:16px/1.35 system-ui,sans-serif;border:1px solid #ced4da;border-radius:8px;",
      "background:#fff;color:#111;box-sizing:border-box}",
      "#blog-annot-chat .bac-row button{padding:6px 12px;border:0;border-radius:8px;",
      "background:var(--annot-accent,#0b5ed7);color:var(--annot-accent-fg,#fff);font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}",
      "#blog-annot-chat .bac-row button:disabled{opacity:.5;cursor:default}",
      "#blog-annot-chat #blog-annot-chat-copy{background:#495057}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) a{color:inherit;text-decoration:underline}",
      // The page's own styles for these must not leak in.
      "#blog-annot-chat :is(.bac-msg,.baq-answer) :is(p,ul,ol,li,blockquote,pre){margin:0;font-size:inherit;line-height:inherit;color:inherit;max-width:none}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer)>:is(p,ul,ol,blockquote,pre)+*{margin-top:8px}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) :is(ul,ol){padding:0 0 0 20px;white-space:normal}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) ul{list-style:disc}#blog-annot-chat :is(.bac-msg,.baq-answer) ol{list-style:decimal}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) li{white-space:pre-wrap}#blog-annot-chat :is(.bac-msg,.baq-answer) li+li{margin-top:4px}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) blockquote{border:0;border-left:3px solid currentColor;padding:0 0 0 10px;background:none}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) :is(code,pre){font:0.92em ui-monospace,Menlo,monospace;background:rgba(127,127,127,.18);color:inherit;border:0;border-radius:4px}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) code{padding:1px 4px}",
      "#blog-annot-chat :is(.bac-msg,.baq-answer) pre{padding:8px;overflow-x:auto;white-space:pre}",
      // The cards. Divs, so that no page's headings or paragraphs restyle them.
      "#blog-annot-chat{--q-bg:#fff;--q-line:#ced4da;--q-dim:#495057;--q-link:#0b5ed7;--q-good:#237032;--q-warn:#8a5a00}",
      "#blog-annot-chat[data-cards]{max-height:min(75vh,640px)}",
      "#blog-annot-chat[data-cards] #blog-annot-chat-log{gap:12px;padding:12px;background:#f1f3f5}",
      "#blog-annot-chat .baq{flex:none;box-sizing:border-box;padding:16px 16px 4px;border:1px solid var(--q-line);",
      "border-radius:12px;background:var(--q-bg);overflow-wrap:anywhere;font-size:15px;line-height:20px}",
      "#blog-annot-chat .baq[data-on]{border-color:var(--q-link)}",
      "#blog-annot-chat .baq-title{font-weight:600;font-size:17px;line-height:22px}",
      "#blog-annot-chat .baq-answer{margin-top:8px;font-size:17px;line-height:24px}",
      "#blog-annot-chat .baq-clip{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}",
      "#blog-annot-chat .baq-answer.baq-clip{-webkit-line-clamp:3}",
      "#blog-annot-chat .baq-doing{margin-top:8px;color:var(--q-dim)}",
      "#blog-annot-chat .baq-then{margin-top:8px;padding-left:12px;border-left:3px solid var(--q-line)}",
      "#blog-annot-chat .baq-then>*+*{margin-top:4px}",
      "#blog-annot-chat .baq-all{display:flex;flex-direction:column;gap:8px;margin-top:12px}",
      "#blog-annot-chat .baq-foot,#blog-annot-chat .baq-about{display:flex;align-items:center;",
      "justify-content:space-between;gap:12px;min-height:44px}",
      "#blog-annot-chat .baq-foot span{font-weight:600;color:var(--q-warn)}",
      "#blog-annot-chat .baq-foot [data-state='answered']{color:var(--q-good)}",
      "#blog-annot-chat .baq-foot :is([data-state='sent'],[data-state='next'],[data-state='stopped']){color:var(--q-dim)}",
      "#blog-annot-chat .baq-link{min-width:44px;min-height:44px;margin:0;padding:0;border:0;background:none;text-align:left;",
      "color:var(--q-link);font:600 15px/20px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}",
      "#blog-annot-chat .baq-link:focus-visible{outline:2px solid var(--q-link);outline-offset:2px;border-radius:4px}",
      "#blog-annot-chat .baq-more{display:block;margin:-4px 0}",
      "#blog-annot-chat .baq-about{padding:0 12px;border-top:1px solid var(--q-line);font-size:15px;color:var(--q-dim)}",
      "#blog-annot-chat .baq-about span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}",
      "#blog-annot-chat :is(.baq-more,.baq-about)[hidden]{display:none}",
      "@media (prefers-color-scheme:dark){#blog-annot-chat{background:#1e1f22;",
      "color:#e9ecef;border-color:#3a3d42;--q-bg:#2c2f33;--q-line:#495057;--q-dim:#adb5bd;--q-link:#8ab4f8;--q-good:#8ce99a;--q-warn:#ffc078}",
      "#blog-annot-chat[data-cards] #blog-annot-chat-log{background:#1e1f22}",
      "#blog-annot-chat .bac-head,#blog-annot-chat .bac-row{border-color:#3a3d42}",
      "#blog-annot-chat .bac-msg[data-who='larry']{background:#2c2f33;color:#e9ecef}",
      "#blog-annot-chat .baq .bac-msg[data-who='larry']{background:#1e1f22}",
      "#blog-annot-chat textarea{background:#2c2f33;color:#e9ecef;border-color:#495057}}",
      "#blog-annot-marks{position:absolute;top:0;left:0;width:0;height:0;",
      "z-index:9990;-webkit-user-select:none;user-select:none}",
      "#blog-annot-marks .bam{position:absolute;width:24px;height:24px;min-height:0;padding:0;",
      "border:0;background:none;cursor:pointer;touch-action:manipulation}",
      // The glyph is CSS, so the button adds no text to the page.
      "#blog-annot-marks .bam::before{content:'';position:absolute;inset:3px;",
      "border-radius:9px 9px 9px 2px;background:#f59f00;",
      "box-shadow:0 0 0 1.5px #fff,0 1px 4px rgba(0,0,0,.45)}",
      "#blog-annot-marks .bam::after{content:'';position:absolute;left:8px;",
      "top:9px;width:8px;height:2px;background:#fff;box-shadow:0 4px 0 #fff}",
      "#blog-annot-marks .bam[data-sent]::before{background:#868e96}",
      "#blog-annot-marks .bam:focus-visible{outline:3px solid var(--annot-accent,#0b5ed7);border-radius:6px}",
      "#blog-annot-pop{position:absolute;box-sizing:border-box;width:300px;",
      "max-width:calc(100vw - 16px);padding:12px;background:#fff;color:#111;",
      "border:1px solid #dee2e6;border-radius:12px;text-align:left;",
      "box-shadow:0 4px 18px rgba(0,0,0,.3);font:14px/1.45 system-ui,sans-serif}",
      "#blog-annot-pop p{margin:0;color:inherit;white-space:pre-wrap;overflow-wrap:anywhere;",
      "max-height:40vh;overflow:auto}",
      "#blog-annot-pop .bap-row{display:flex;gap:8px;align-items:center;margin-top:10px}",
      "#blog-annot-pop .bap-row span{margin-right:auto;font-size:12px;color:#6c757d}",
      "#blog-annot-pop button{padding:7px 12px;border:0;border-radius:8px;",
      "background:#e9ecef;color:#212529;font:600 13px/1.2 system-ui,sans-serif;",
      "cursor:pointer}",
      "@media (prefers-color-scheme:dark){#blog-annot-pop{background:#1e1f22;",
      "color:#e9ecef;border-color:#3a3d42}#blog-annot-pop .bap-row span{color:#adb5bd}",
      "#blog-annot-pop button{background:#495057;color:#fff}}",
      "@media print{#blog-annot-marks{display:none}}",
      ".blog-annot-off #blog-annot-marks{display:none!important}",
      ".blog-annot-off #blog-annot-btn,.blog-annot-off #blog-annot-pill,",
      ".blog-annot-off #blog-annot-modal,.blog-annot-off #blog-annot-chat,",
      ".blog-annot-off #blog-annot-talkbox{display:none!important}",
      GIVEN.targets ? GIVEN.targets + "{cursor:pointer}" : "", // iOS sends a tap only to what looks clickable
    ].join("");
    // The marks are on the page's own text, so their style is the page's too.
    var markCss = [
      "::highlight(blog-annot){background-color:rgba(255,212,59,.45)}",
      "::highlight(blog-annot-sent){background-color:rgba(134,142,150,.22)}",
      "::highlight(blog-annot-open){background-color:rgba(255,169,40,.75);color:#212529}",
    ].join("");
    if (ROOT) addStyle(css, ROOT);
    addStyle(ROOT ? markCss : markCss + css, document);

    var btn = document.createElement("button");
    btn.id = "blog-annot-btn";
    btn.type = "button";
    btn.textContent = "💬 Comment";
    put(btn);

    var TALK_TITLE =
      "Talk while pointing: what you say goes to Larry with what you point at";
    var pill = document.createElement("div");
    pill.id = "blog-annot-pill";
    if (!THREAD) pill.className = "ba-menu";
    pill.innerHTML =
      '<span id="blog-annot-report" role="status"></span>' +
      '<span id="blog-annot-rest"><span id="blog-annot-count">Review (0)</span>' +
      '<button type="button" id="blog-annot-send"' +
      (THREAD ? ' class="ba-main"' : "") +
      ">" +
      icon("send") +
      '<span class="ba-w"></span></button>' +
      '<button type="button" id="blog-annot-open">' +
      icon("list") +
      '<span>Read comments<small id="blog-annot-more-count"></small></span></button>' +
      (THREAD
        ? ""
        : '<button type="button" id="blog-annot-check" title="See if this page can reach Larry">' +
          icon("check") +
          "<span>Check connection</span></button>") +
      (SAME_HOST
        ? ""
        : '<button type="button" id="blog-annot-connect"' +
          (LARRY ? " hidden" : "") +
          ">" +
          icon("link") +
          "Connect to Larry</button>") +
      '<span id="blog-annot-prs" hidden></span></span>' +
      (THREAD
        ? ""
        : iconButton(
            'id="blog-annot-more" class="ba-ico" title="More" ' +
              'aria-expanded="false" aria-controls="blog-annot-rest"',
            "more",
            "More"
          ) +
          iconButton(
            'id="blog-annot-chat-toggle" class="ba-ico" title="Chat with Larry about this page"',
            "chat",
            "Chat"
          )) +
      (OWN_WAY && !TALK
        ? ""
        : iconButton(
            'id="blog-annot-talk" class="ba-ico" hidden title="' + TALK_TITLE + '"',
            "mic",
            "Talk"
          ));
    put(pill);

    // More opens the rest above the bar; anything else tapped closes it.
    var sendBtn = byId("blog-annot-send");
    var reportEl = byId("blog-annot-report");
    var moreBtn = byId("blog-annot-more");
    function setMore(open) {
      if (moreBtn) moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    function moreOpen() {
      return !!moreBtn && moreBtn.getAttribute("aria-expanded") === "true";
    }
    if (moreBtn) {
      var badge = document.createElement("span");
      badge.id = "blog-annot-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.hidden = true;
      moreBtn.appendChild(badge);
      pill.addEventListener("click", function (e) {
        if (e.target.closest("[data-stay]")) return;
        setMore(moreBtn.contains(e.target) && !moreOpen());
      });
      listen("pointerdown", function (e) {
        if (!pill.contains(e.target)) setMore(false);
      });
      listen("keydown", function (e) {
        if (e.key !== "Escape" || !moreOpen()) return;
        setMore(false);
        moreBtn.focus();
      });
    }
    // With Larry connected the bar is one icon, and More's menu holds the rest:
    // his state, Chat, Talk and, only when there are any, the kept comments.
    // Once, as a page that has found him does not lose him again.
    var countEl = byId("blog-annot-count");
    var openBtn = byId("blog-annot-open");
    var checkBtn = byId("blog-annot-check");
    var folded = false;
    var larrySays = ""; // his state in words
    function fold() {
      if (folded || THREAD || !LARRY) return;
      folded = true;
      pill.classList.add("ba-one");
      var rest = byId("blog-annot-rest");
      // the note box sends, and the count is on the icon
      sendBtn.remove();
      countEl.remove();
      pill.insertBefore(moreBtn, rest); // Tab goes on from it into the menu
      moreBtn.querySelector(".ba-svg").outerHTML = icon("larry");
      moreBtn.insertAdjacentHTML(
        "beforeend",
        '<span id="blog-annot-larry-dot" class="ba-health" aria-hidden="true"></span>'
      );
      checkBtn.innerHTML =
        '<span class="ba-health" aria-hidden="true"></span>' +
        '<span><span id="blog-annot-larry-says"></span><small></small></span>';
      openBtn.querySelector("span").firstChild.data = "Comments";
      rest.appendChild(openBtn);
      ["blog-annot-chat-toggle", "blog-annot-talk"].forEach(function (id) {
        var b = byId(id);
        if (!b) return;
        b.classList.remove("ba-ico"); // it has its words here
        rest.appendChild(b);
      });
      // A transport has no check card: a tap asks it again, if it can say.
      if (TRANSPORT && !TRANSPORT.status) checkBtn.disabled = true;
      else if (TRANSPORT) checkBtn.setAttribute("data-stay", "");
      setDot(TRANSPORT && !TRANSPORT.status ? "untried" : "unknown");
    }
    var LARRY_TITLES = {
      unknown: "Larry: checking…",
      untried: "Larry: not tried yet",
      idle: "Larry: idle, ready",
      busy: "Larry: busy",
      down: "Larry: down",
      unreachable: "Larry: unreachable (not on the tailnet?)",
      answered: "Larry: connected",
      failed: "Larry: the last try failed",
    };
    function setDot(state, status) {
      if (!folded) return;
      var down = ["down", "unreachable", "failed"].indexOf(state) >= 0;
      larrySays = LARRY_TITLES[state] || "Larry: " + state;
      if (state === "busy" && status && status.queued)
        larrySays += ", " + status.queued + " queued";
      if (down && status && status.why) larrySays += " (" + status.why + ")";
      pill.querySelectorAll(".ba-health").forEach(function (dot) {
        dot.setAttribute(
          "data-state",
          down ? "down" : state === "answered" ? "idle" : state
        );
      });
      byId("blog-annot-larry-says").textContent = larrySays;
      checkBtn.querySelector("small").textContent =
        down && !checkBtn.disabled ? "Check connection" : "";
      paintMore();
    }
    // On the icon: how much is not sent. In its name: that, and Larry's state.
    var chatLeft = 0; // chat messages not sent
    function paintMore() {
      if (!moreBtn) return;
      var n = toSend().length;
      badge.textContent = n + chatLeft;
      badge.hidden = !(n + chatLeft);
      var talkBtn = byId("blog-annot-talk");
      var name = [
        folded ? (talkBtn && !talkBtn.hidden ? "Chat and Talk" : "Chat") : "More",
        n ? n + (n === 1 ? " comment" : " comments") + " not sent" : "",
        chatLeft
          ? chatLeft + (chatLeft === 1 ? " message" : " messages") + " not sent"
          : "",
        folded ? larrySays : "",
      ]
        .filter(Boolean)
        .join(", ");
      moreBtn.setAttribute("aria-label", name);
      if (folded) moreBtn.title = name;
    }

    // Holding an icon shows its name and does nothing else.
    function nameOnHold(root) {
      var timer = null;
      var held = null;
      function end() {
        clearTimeout(timer);
        if (held) held.classList.remove("ba-named");
      }
      root.addEventListener("pointerdown", function (e) {
        end();
        held = null;
        var b = e.target.closest(".ba-ico");
        if (!b || b.hasAttribute("data-say") || b.querySelector(".ba-w").offsetWidth > 1)
          return;
        timer = setTimeout(function () {
          held = b;
          b.classList.add("ba-named");
        }, 500);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
        root.addEventListener(type, end);
      });
      root.addEventListener("contextmenu", function (e) {
        if (e.target.closest(".ba-ico")) e.preventDefault();
      });
      root.addEventListener(
        "click",
        function (e) {
          var was = held;
          held = null;
          if (!was || !e.detail || !was.contains(e.target)) return;
          e.preventDefault();
          e.stopPropagation();
        },
        true
      );
    }
    nameOnHold(pill);

    var modal = document.createElement("div");
    modal.id = "blog-annot-modal";
    modal.innerHTML = '<div id="blog-annot-card"></div>';
    put(modal);
    var card = modal.firstChild;

    // The note box is going: its words are kept, and its mic goes off. The
    // last words still come to its `input`, on the page or not.
    function leaveNote() {
      composerKeys = null;
      if (!rememberNote) return;
      rememberNote();
      rememberNote = null;
      var ta = byId("blog-annot-text");
      var box = pageBox();
      if (box && box.dictating && box.dictating(ta)) box.stop();
    }
    function showModal(html) {
      leaveNote();
      card.innerHTML = html;
      modal.style.display = "flex";
    }
    function hideModal() {
      leaveNote();
      modal.style.display = "none";
      card.innerHTML = "";
      countNotes();
    }
    // Close on a backdrop click only when the press also began on the
    // backdrop: the double-click that opens the composer ends with its
    // release (and a phone's synthetic click) landing on the fresh backdrop.
    var backdropPress = false;
    modal.addEventListener("pointerdown", function (e) {
      backdropPress = e.target === modal;
    });
    modal.addEventListener("click", function (e) {
      if (e.target === modal && backdropPress) hideModal();
      backdropPress = false;
    });
    function modalOpen() {
      return modal.style.display === "flex";
    }

    // Keyboard submit/cancel for the composer. Registered once on document so
    // it fires no matter which control has focus (textarea, Send, or nothing);
    // `composerKeys` is non-null only while the composer is open, so this is
    // inert the rest of the time.
    var composerKeys = null;
    var IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || "");
    listen("keydown", function (e) {
      if (!composerKeys) return;
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        composerKeys.cancel();
        return;
      }
      var isEnter = e.key === "Enter" || e.keyCode === 13;
      // Cmd+Enter on mac, Ctrl+Enter elsewhere. Accept either on both — a
      // Bluetooth keyboard on an iPad can report whichever it likes.
      // With a transport only from inside the box, where the page can't make one.
      if (
        isEnter &&
        (e.metaKey || e.ctrlKey) &&
        (!TRANSPORT || card.contains(e.target))
      ) {
        e.preventDefault();
        composerKeys.send();
      }
    });

    // Enter with the Comment bubble up opens the composer, as a tap would.
    listen("keydown", function (e) {
      var shown = btn.style.display === "block";
      if (!enterOpensComposer(e, live, !!composerKeys, shown)) return;
      e.preventDefault();
      if (pending) openComposer(pending);
    });

    // Send is greyed out with nothing buffered or mid-send.
    // On a page with its own thread the pill shows only while it has something
    // to say: notes waiting, or how a send went.
    var sending = false;
    var underWay = Promise.resolve(); // the send `sending` is about, or the last one
    var labelTimer = null;
    var report = ""; // how a send went, for a moment
    function sendLabel(text, ms) {
      clearTimeout(labelTimer);
      report = text || "";
      if (ms)
        labelTimer = setTimeout(function () {
          if (!sending) sendLabel();
        }, ms);
      paintSend();
      pill.hidden =
        !!THREAD && !text && !loadBuffer().length && !drafts().length;
    }
    // On a phone Send is in the menu, and once Larry is connected there is none,
    // so the report shows outside the bar too.
    function paintSend() {
      var n = toSend().length;
      sendBtn.querySelector(".ba-w").textContent =
        report ||
        (n ? "Send " + n + (n === 1 ? " comment" : " comments") : "Send to Larry");
      reportEl.textContent = report;
    }
    function countNotes() {
      var n = toSend().length;
      var half = drafts().length;
      var done = OWN_WAY ? 0 : loadNotes(HANDLED_KEY).filter(onPage).length;
      if (THREAD && (n || half)) pill.hidden = false;
      countEl.textContent =
        "Review (" +
        n +
        ")" +
        (half ? " · Unfinished (" + half + ")" : "") +
        (done ? " · Handled (" + done + ")" : "");
      if (folded) openBtn.hidden = !(n || half || done);
      byId("blog-annot-more-count").textContent = [
        folded && n ? n + " not sent" : "",
        half ? half + " unfinished" : "",
        done ? done + " handled" : "",
      ]
        .filter(Boolean)
        .join(", ");
      sendBtn.disabled = sending || !n;
      paintSend();
      paintMore();
    }
    function refreshPill() {
      foldHandled();
      countNotes();
      drawMarks();
    }

    // --------------------------------------- notes on the page (ON THE PAGE)
    var marks = document.createElement("div");
    marks.id = "blog-annot-marks";
    put(marks);
    var pop = null;
    var popKey = "";
    // Marked as sent: since this page loaded, or with `keepSent` every stored one.
    var sentHere = GIVEN.keepSent ? loadNotes(SENT_KEY) : [];
    function addSent(a) {
      sentHere = without(sentHere, a).concat([a]);
      if (!OWN_WAY || GIVEN.keepSent) putNote(a, SENT_KEY);
    }

    // ----------------------------------------- see WHAT BECAME OF A NOTE
    var states = {}; // id -> {state, ts, what, commit}, as the Cockpit last said
    var asking = Promise.resolve(); // the last ask; never rejects

    function isClosed(s) {
      return !!s && (s.state === "handled" || s.state === "wont");
    }
    // Did `ts` come after `than`? A missing one never did.
    function isAfter(ts, than) {
      return Date.parse(ts) > (Date.parse(than) || 0);
    }

    // Moves what Larry closed out of the open and sent notes, and back what
    // he opened again. True when a note moved. Not during a send, which holds
    // the notes it sends; the send ends with a refreshPill.
    function foldHandled() {
      if (OWN_WAY || sending) return false;
      var moved = false;
      [BUF_KEY, SENT_KEY].forEach(function (from) {
        loadNotes(from).forEach(function (a) {
          var s = states[noteId(a)];
          if (!isClosed(s) || !isAfter(s.ts, a.reopened)) return;
          if (isAfter(a.edited, s.ts)) return;
          a.outcome = s;
          moved = moveNote(a, from, HANDLED_KEY) || moved;
        });
      });
      loadNotes(HANDLED_KEY).forEach(function (a) {
        var s = states[noteId(a)];
        if (!s || !isAfter(s.ts, a.outcome.ts)) return;
        if (isClosed(s)) {
          a.outcome = s; // he said it again, in other words
          moved = putNote(a, HANDLED_KEY) || moved;
        } else if (s.state === "open") moved = reopenNote(a) || moved;
      });
      loadNotes(HANDLED_KEY).forEach(function (a) {
        sentHere = without(sentHere, a);
      });
      return moved;
    }

    // Back to the open notes, where it waits for a Send. The closing it undoes
    // stays on it, so that one never folds it again.
    function reopenNote(a) {
      a.reopened = a.outcome.ts;
      delete a.outcome;
      delete a.toChat;
      delete a.batch;
      return moveNote(a, HANDLED_KEY, BUF_KEY);
    }

    // Igor's Reopen, or his Edit ({comment, intent}). The Cockpit is told; if
    // it can't be reached the note is open here all the same.
    function reopenByHand(a, change) {
      var closedAt = a.outcome.ts;
      if (change) {
        a.comment = change.comment;
        a.intent = change.intent;
        a.edited = new Date().toISOString();
      }
      if (!reopenNote(a)) {
        if (!change)
          alert("Could not reopen the comment (localStorage full or blocked).");
        return false;
      }
      refreshPill();
      if (LARRY)
        chatFetch("/page-comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            page: pageAddress(a.permalink),
            id: noteId(a),
            ts: closedAt,
            aliases: ALIASES,
          }),
        }).catch(function () {});
      return true;
    }

    // A Cockpit out of reach, or one without the route, changes nothing.
    function askStates() {
      if (OWN_WAY || !LARRY || !live) return asking;
      var kept = [BUF_KEY, SENT_KEY, HANDLED_KEY].some(function (key) {
        return loadNotes(key).some(onPage);
      });
      if (!kept) return asking;
      var init = { cache: "no-store" };
      // Everywhere: a phone can leave a suspended tab's request hanging, and
      // the notes waiting for the chat wait for this one.
      if (window.AbortSignal && AbortSignal.timeout)
        init.signal = AbortSignal.timeout(COCKPIT_TIMEOUT_MS);
      asking = chatFetch(
        "/page-comments?page=" +
          encodeURIComponent(pageAddress(permalink())) +
          aliasQuery(ALIASES),
        init
      ).then(
        function (out) {
          var got = (out && out.states) || {};
          Object.keys(got).forEach(function (id) {
            states[id] = got[id];
          });
          var moved = foldHandled();
          refreshPill();
          if (moved && byId("blog-annot-list")) openReview();
        },
        function () {}
      );
      return asking;
    }
    on(document, "visibilitychange", function () {
      if (!document.hidden) askStates();
    });
    on(window, "focus", askStates);
    on(window, "pageshow", function (e) {
      if (e.persisted) askStates();
    });

    // Every [start, end] of the quote in the text. Whitespace may differ. In
    // steps, since one pattern of 2000 words overflows the browser's stack.
    var HIT_STEP = 200; // words
    function findHits(text, quote) {
      var words = String(quote || "").match(/\S+/g) || [];
      var steps = [];
      for (var w = 0; w < words.length; w += HIT_STEP)
        steps.push(
          new RegExp(
            (w ? "\\s*" : "") +
              words
                .slice(w, w + HIT_STEP)
                .map(function (word) {
                  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                })
                .join("\\s*"),
            w ? "y" : "g"
          )
        );
      var hits = [];
      for (var m; steps.length && (m = steps[0].exec(text));) {
        var end = steps[0].lastIndex;
        for (var i = 1; i < steps.length && end; i++) {
          steps[i].lastIndex = end;
          end = steps[i].test(text) ? steps[i].lastIndex : 0;
        }
        if (end) hits.push([m.index, end]);
        steps[0].lastIndex = end || m.index + 1;
      }
      return hits;
    }

    // The quote in the text on show (the diff view while that is open), or
    // null. Of repeats, the one whose surroundings best match the saved
    // prefix and suffix; of those that match alike, the one it was made on.
    function findQuote(page, a) {
      function squash(t) {
        return String(t || "").replace(/\s+/g, "");
      }
      function same(x, y, fromEnd) {
        var k = 0;
        while (
          k < x.length &&
          k < y.length &&
          x.charAt(fromEnd ? x.length - 1 - k : k) ===
            y.charAt(fromEnd ? y.length - 1 - k : k)
        )
          k++;
        return k;
      }
      var before = squash(a.prefix);
      var after = squash(a.suffix);
      var best = null;
      var bestScore = -1;
      var hits = findHits(page.text, a.quote);
      page.hits = hits.length;
      hits.forEach(function (hit, i) {
        var score =
          same(
            squash(page.text.slice(Math.max(0, hit[0] - 80), hit[0])),
            before,
            true
          ) +
          same(squash(page.text.slice(hit[1], hit[1] + 80)), after, false) +
          (a.matches === hits.length && a.match === i + 1 ? 0.5 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = hit;
        }
      });
      if (!best) return null;
      var range = document.createRange();
      page.pieces.forEach(function (p) {
        var to = p.at + p.node.data.length;
        if (best[0] >= p.at && best[0] < to)
          range.setStart(p.node, best[0] - p.at);
        if (best[1] > p.at && best[1] <= to)
          range.setEnd(p.node, best[1] - p.at);
      });
      return range;
    }

    // What is never quoted: code, what the diff view struck out, text boxes,
    // the tool itself, and the page's own boxes (the `skip` setting).
    var OWN_UI = "[id^=blog-annot]" + (GIVEN.skip ? "," + GIVEN.skip : "");
    var SKIP =
      "script,style,del,.rd-removed,.rd-li-removed,.rd-note,.rd-summary," +
      "textarea,select," +
      OWN_UI;
    function shownText() {
      var root = document.getElementById("rich-diff-view") || articleRoot();
      var walker = document.createTreeWalker(root, 4 /* SHOW_TEXT */);
      var page = { text: "", pieces: [] };
      for (var n; (n = walker.nextNode());) {
        if (n.parentElement.closest(SKIP)) continue;
        page.pieces.push({ node: n, at: page.text.length });
        page.text += n.data;
      }
      return page;
    }

    function closePop(refocus) {
      if (!pop) return;
      pop.remove();
      pop = null;
      var from = refocus && marks.querySelector('[aria-expanded="true"]');
      popKey = "";
      drawMarks();
      if (from) from.focus();
    }

    function deleteNote(a, quiet) {
      var ok = saveBuffer(
        loadBuffer().filter(function (b) {
          return noteKey(b) !== noteKey(a);
        }),
        quiet
      );
      if (ok) keep(DRAFT_KEY + a.permalink + "|" + noteKey(a), null);
      closePop();
      refreshPill();
      return ok;
    }

    function openPop(a, sent, button) {
      closePop();
      popKey = noteKey(a);
      pop = document.createElement("div");
      pop.id = "blog-annot-pop";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", "Your comment");
      pop.tabIndex = -1;
      var text = document.createElement("p");
      text.textContent = a.comment || "(no comment)";
      var row = document.createElement("div");
      row.className = "bap-row";
      var kind = document.createElement("span");
      kind.textContent = [
        kindOf(a),
        sent ? "sent" : a.batch && !sending ? "not sent" : "",
      ]
        .filter(Boolean)
        .join(" · ");
      row.appendChild(kind);
      function action(label, run) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.onclick = run;
        row.appendChild(b);
      }
      if (!sent) {
        action("Edit", function () {
          closePop();
          openComposer(a, a);
        });
        action("Delete", function () {
          if (window.confirm("Delete this comment?")) deleteNote(a);
        });
      }
      if (sent && GIVEN.keepSent)
        action("Remove mark", function () {
          sentHere = without(loadNotes(SENT_KEY), a);
          saveNotes(SENT_KEY, sentHere);
          closePop();
          drawMarks();
        });
      action("Close", function () {
        closePop(true);
      });
      pop.appendChild(text);
      pop.appendChild(row);
      // Next in the tab order after its bubble.
      button.after(pop);
      drawMarks();
      pop.focus({ preventScroll: true });
    }

    listen("keydown", function (e) {
      if (pop && e.key === "Escape") {
        e.preventDefault();
        closePop(true);
      }
    });
    listen("click", function (e) {
      if (pop && !marks.contains(e.target)) closePop();
    });

    // Bubbles are kept by note, so a redraw never drops focus or the popup.
    var bubbles = {};
    drawMarks = function () {
      if (closed) return; // a late answer must not undo the next one's marks
      var shown = {
        "blog-annot": [],
        "blog-annot-sent": [],
        "blog-annot-open": [],
      };
      var notes = live
        ? sentHere
            .map(function (a) {
              return { a: a, sent: true };
            })
            .concat(
              loadBuffer().map(function (a) {
                return { a: a, sent: false };
              })
            )
            .filter(function (n) {
              return onPage(n.a);
            })
        : [];
      var page = notes.length ? shownText() : null;
      var origin = marks.getBoundingClientRect();
      var width = document.documentElement.clientWidth;
      var kept = {};
      var spots = [];
      notes.forEach(function (n) {
        var spot = locate(page, n.a);
        if (!spot) return;
        var key = noteKey(n.a);
        var name =
          key === popKey
            ? "blog-annot-open"
            : n.sent
              ? "blog-annot-sent"
              : "blog-annot";
        if (spot.range) shown[name].push(spot.range);
        var rects = spot.rects;
        // No box: the quote is in a collapsed section.
        if (!rects.length) return;
        var r = rects[rects.length - 1];
        var b = bubbles[key];
        if (!b) {
          b = document.createElement("button");
          b.type = "button";
          b.className = "bam";
          marks.appendChild(b);
        }
        kept[key] = bubbles[key] = b;
        b.setAttribute(
          "aria-label",
          (n.sent ? "Sent comment" : "Comment") +
            " on: " +
            n.a.quote.trim().replace(/\s+/g, " ").slice(0, 80)
        );
        b.setAttribute("aria-expanded", String(key === popKey));
        b.toggleAttribute("data-sent", n.sent);
        b.onclick = function () {
          if (popKey === key) closePop(true);
          else openPop(n.a, n.sent, b);
        };
        var left = Math.min(r.right - 4, width - 26);
        var top = r.top - 13;
        // Two notes ending at the same place sit side by side.
        while (
          spots.some(function (s) {
            return Math.abs(s[0] - left) < 22 && Math.abs(s[1] - top) < 20;
          })
        ) {
          left += 22;
          if (left > width - 26) {
            left = Math.max(2, r.left);
            top += 22;
          }
        }
        spots.push([left, top]);
        b.style.left = Math.round(left - origin.left) + "px";
        b.style.top = Math.round(top - origin.top) + "px";
        if (key === popKey && pop) {
          pop.style.left =
            Math.round(
              Math.max(8, Math.min(left, width - pop.offsetWidth - 8)) -
                origin.left
            ) + "px";
          pop.style.top = Math.round(r.bottom + 6 - origin.top) + "px";
        }
      });
      Object.keys(bubbles).forEach(function (key) {
        if (kept[key]) return;
        bubbles[key].remove();
        delete bubbles[key];
        if (key !== popKey) return;
        popKey = "";
        if (pop) pop.remove();
        pop = null;
      });
      if (!window.CSS || !CSS.highlights || !window.Highlight) return;
      Object.keys(shown).forEach(function (name) {
        var h = new Highlight();
        shown[name].forEach(function (range) {
          h.add(range);
        });
        CSS.highlights.set(name, h);
      });
    };

    // Images loading, sections folding, the diff view and rotation all
    // change a size; another tab changes the buffer. A <details> can fold
    // without one, as in a column of a fixed height, but always says so.
    var drawQueued = false;
    function drawSoon() {
      if (drawQueued) return;
      drawQueued = true;
      requestAnimationFrame(function () {
        drawQueued = false;
        drawMarks();
      });
    }
    undo.push(function () {
      if (window.CSS && CSS.highlights)
        ["blog-annot", "blog-annot-sent", "blog-annot-open"].forEach(
          function (name) {
            CSS.highlights.delete(name);
          }
        );
    });
    function stopWatching(observer) {
      undo.push(function () {
        observer.disconnect();
      });
    }
    if (window.ResizeObserver) {
      var sizes = new ResizeObserver(drawSoon);
      stopWatching(sizes);
      sizes.observe(document.body);
      sizes.observe(articleRoot());
    }
    // A page that changes in place redraws its text under the marks. Not when
    // that is the whole body, where the tool's own parts would set it off; in a
    // shadow root they can't, and any site may replace its article element, or
    // its whole body.
    var watched = SHADOW ? document.documentElement : articleRoot();
    var watchTimer = null;
    if (
      GIVEN.page &&
      window.MutationObserver &&
      (SHADOW || watched !== document.body)
    ) {
      var changes = new MutationObserver(function () {
        if (!SHADOW) {
          drawSoon();
          followPage();
          return;
        }
        // Any site at all: some change without a pause.
        if (watchTimer) return;
        watchTimer = setTimeout(function () {
          watchTimer = null;
          if (closed) return;
          drawSoon();
          followPage();
        }, 300);
      });
      changes.observe(watched, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      stopWatching(changes);
    }
    on(window, "resize", drawSoon);
    on(document, "toggle", drawSoon, true); // it does not bubble
    on(window, "storage", function (e) {
      if (e.key === SENT_KEY && GIVEN.keepSent) sentHere = loadNotes(SENT_KEY);
      if ([BUF_KEY, SENT_KEY, HANDLED_KEY].indexOf(e.key) >= 0) refreshPill();
    });
    fold();
    sendLabel();
    refreshPill();

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c];
      });
    }

    // --------------------------------------------------------- capture flow
    var pending = null;

    function hideBtn() {
      btn.style.display = "none";
    }

    // Keep the bubble on-screen on narrow phones.
    function showBtn(x, y) {
      var maxLeft = window.scrollX + document.documentElement.clientWidth - 130;
      x = Math.max(window.scrollX + 8, Math.min(x, maxLeft));
      if (ROOT) {
        // from the root's own corner, wherever the loader put it
        var origin = marks.getBoundingClientRect();
        x -= origin.left + window.scrollX;
        y -= origin.top + window.scrollY;
      }
      btn.style.top = y + 8 + "px";
      btn.style.left = x + "px";
      btn.style.display = "block";
    }

    function positionBtn(range) {
      var rects = range.getClientRects();
      var r = rects.length
        ? rects[rects.length - 1]
        : range.getBoundingClientRect();
      if (!r || (!r.width && !r.height)) return hideBtn();
      showBtn(r.left + window.scrollX, r.bottom + window.scrollY);
    }

    // ------------------------------------------------ whole elements (TARGETS)
    // A tap on one offers it; a tap anywhere else puts the bubble away. Never
    // prevents the tap, and leaves alone what a tap already does something to.
    var OWN_TAP =
      "input,textarea,select,button,a,label,summary,[data-no-comment]";
    var offeredAt = 0;
    offerAt = function (target, x, y) {
      if (!live || modalOpen() || !target || !target.quote) return;
      pending = {
        kind: target.kind,
        quote: String(target.quote).replace(/\s+/g, " ").trim(),
        prefix: "",
        suffix: "",
      };
      offeredAt = Date.now();
      showBtn(x, y);
    };
    function elementTarget(el) {
      var quote = el.getAttribute("data-quote");
      return {
        kind: el.getAttribute("data-comment"),
        quote: (quote === null ? el.textContent : quote)
          .replace(/\s+/g, " ")
          .trim(),
      };
    }
    if (GIVEN.targets)
      listen("click", function (e) {
        // the click a long press or a tap ends with is not a tap elsewhere
        if (!live || modalOpen() || Date.now() - offeredAt < 600) return;
        if (!e.target.closest || e.target.closest(OWN_UI)) return;
        var sel = window.getSelection();
        if (sel && sel.toString().trim()) return; // the selection's bubble
        var el = e.target.closest(GIVEN.targets);
        if (!el || e.target.closest(OWN_TAP)) return hideBtn();
        var r = el.getBoundingClientRect();
        offerAt(
          elementTarget(el),
          (e.pageX || r.left + window.scrollX) - 20,
          r.bottom + window.scrollY - 12
        );
      });

    // Having a box does not mean it shows: Chromium keeps the boxes of all that
    // is in a closed <details>.
    function shows(el) {
      return !el.checkVisibility || el.checkVisibility();
    }
    function textShows(text) {
      var el = text.parentElement;
      // checkVisibility says no for these, though their text shows
      while (window.getComputedStyle(el).display === "contents")
        el = el.parentElement;
      // Text straight in a closed <details> is hidden, the element itself is not.
      return !el.matches("details:not([open])") && shows(el);
    }
    // The boxes of the quote up to its last words that show.
    function shownRects(page, range) {
      var last = page.pieces
        .filter(function (p) {
          return range.intersectsNode(p.node) && textShows(p.node);
        })
        .pop();
      if (!last || !range.getClientRects) return [];
      var shown = range.cloneRange();
      if (last.node !== range.endContainer) shown.setEndAfter(last.node);
      return shown.getClientRects();
    }

    // Where a note is on the page now: {range, rects}, or null. A note on a
    // whole element is found by its kind and quote; one whose quote is no
    // element's (a point on a map) goes on the [data-comment-area] of its kind.
    function locate(page, a) {
      if (!a.kind) {
        var range = findQuote(page, a);
        return range && { range: range, rects: shownRects(page, range) };
      }
      var el = null;
      if (GIVEN.targets)
        el = [].filter.call(
          document.querySelectorAll(GIVEN.targets),
          function (t) {
            var is = elementTarget(t);
            return is.kind === a.kind && is.quote === a.quote;
          }
        )[0];
      var inside = null;
      if (el) {
        inside = document.createRange();
        inside.selectNodeContents(el);
      } else {
        el = document.querySelector('[data-comment-area="' + a.kind + '"]');
      }
      return (
        el && {
          range: inside,
          rects:
            el.getClientRects().length && shows(el)
              ? [el.getBoundingClientRect()]
              : [],
        }
      );
    }

    function onSelectionSettled() {
      if (!live || modalOpen()) return hideBtn();
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        // the bubble a tap on an element raised is not the selection's
        if (!pending || !pending.kind) hideBtn();
        return;
      }
      var range = sel.getRangeAt(0);
      if (!range.toString().trim()) return hideBtn();
      // a selection in the tool or the page's own boxes is not a quote
      var where = range.commonAncestorContainer;
      if (where.nodeType !== 1) where = where.parentNode;
      if (where && where.closest && where.closest(OWN_UI)) return hideBtn();
      var sel_info = selectorFromRange(range);
      if (!sel_info) return hideBtn();
      pending = sel_info;
      positionBtn(range);
    }

    // mouseup covers desktop; selectionchange (debounced) covers iOS Safari
    // touch selection, where mouseup fires unreliably and the handles keep
    // moving after the initial gesture.
    listen("mouseup", function () {
      setTimeout(onSelectionSettled, 10);
    });

    var selTimer = null;
    on(document, "selectionchange", function () {
      if (selTimer) clearTimeout(selTimer);
      selTimer = setTimeout(onSelectionSettled, 350);
    });

    // Both, so a tap on the bubble registers immediately on iOS instead of
    // waiting out the 300ms click delay (and losing the selection first).
    ["click", "touchend"].forEach(function (evt) {
      btn.addEventListener(evt, function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (pending) openComposer(pending);
      });
    });

    // ------------------------------------------------- double-click to note
    function pointInSelection(x, y) {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
      var rects = sel.getRangeAt(0).getClientRects();
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (
          x >= r.left - 4 &&
          x <= r.right + 4 &&
          y >= r.top - 4 &&
          y <= r.bottom + 4
        )
          return true;
      }
      return false;
    }

    function caretAt(x, y) {
      if (document.caretPositionFromPoint) {
        var p = document.caretPositionFromPoint(x, y);
        return p ? { node: p.offsetNode, offset: p.offset } : null;
      }
      if (document.caretRangeFromPoint) {
        var r = document.caretRangeFromPoint(x, y);
        return r ? { node: r.startContainer, offset: r.startOffset } : null;
      }
      return null;
    }

    // The newest waiting note on this page whose quote covers the point.
    // Not offered in the diff view.
    function savedNoteAt(x, y) {
      var caret = caretAt(x, y);
      if (!caret || document.getElementById("rich-diff-view")) return null;
      var page = shownText();
      return (
        loadBuffer()
          .reverse()
          .filter(function (a) {
            if (!onPage(a)) return false;
            var spot = locate(page, a);
            return (
              spot &&
              spot.range &&
              spot.range.comparePoint(caret.node, caret.offset) === 0
            );
          })[0] || null
      );
    }

    function ownUi(node) {
      return btn.contains(node) || pill.contains(node) || modal.contains(node);
    }

    var lastPress = null;
    listen(
      "pointerdown",
      function (e) {
        if (!live || modalOpen() || ownUi(e.target) || e.button > 0) {
          lastPress = null;
          return;
        }
        var press = { t: Date.now(), x: e.clientX, y: e.clientY, sel: null };
        if (isDoublePress(lastPress, press)) {
          var snap = lastPress.sel;
          lastPress = null;
          if (!snap) return; // no selection: the browser selects a word
          e.preventDefault();
          var saved = savedNoteAt(press.x, press.y);
          if (saved) openComposer(saved, saved);
          else openComposer(snap);
          return;
        }
        // Measured from the live selection, not `pending`, which lags
        // moving touch handles by the selectionchange debounce.
        if (
          btn.style.display === "block" &&
          pointInSelection(press.x, press.y)
        ) {
          press.sel = selectorFromRange(window.getSelection().getRangeAt(0));
        }
        lastPress = press;
      },
      true
    );
    // The second press's mousedown would select a word behind the composer
    // and pull focus off the note box.
    listen(
      "mousedown",
      function (e) {
        if (live && modalOpen() && !card.contains(e.target)) e.preventDefault();
      },
      true
    );

    function noteFrom(sel_info, comment, intent, on) {
      var entry = {
        permalink: on ? on.permalink : permalink(),
        origin: ORIGIN,
        title: on ? on.title : title(),
        source: SRC.path,
        quote: sel_info.quote,
        prefix: sel_info.prefix,
        suffix: sel_info.suffix,
        comment: comment,
        intent: intent,
        ts: new Date().toISOString(),
        version: pageVersion(),
      };
      // The blog's own notes go without: the Cockpit words a review that names
      // a repo as an explainer's.
      if (!ON_BLOG && SRC.repo) {
        entry.source_repo = SRC.repo;
        entry.branch = SRC.branch;
      }
      if (sel_info.diff) entry.diff = sel_info.diff;
      if (sel_info.kind) entry.kind = sel_info.kind;
      if (sel_info.selector) entry.selector = sel_info.selector;
      if (sel_info.match) {
        entry.match = sel_info.match;
        entry.matches = sel_info.matches;
      }
      return entry;
    }

    // Sends the note its box just kept, so a failed send leaves it on the Review
    // list. One sent while another is on its way waits for its turn. With no
    // Cockpit it goes the way the bar's Send does.
    function sendKept(a) {
      if (sending)
        return underWay.then(function () {
          return sendKept(a);
        });
      // read again: it may have been edited, deleted or sent while it waited
      var now = loadBuffer().filter(function (b) {
        return noteKey(b) === noteKey(a);
      });
      if (!live || !now.length) return Promise.resolve();
      if (!LARRY)
        return sendToLarry(false, function (b) {
          return b.toChat;
        });
      return (TRANSPORT ? sendToChat(now) : flushToCockpit()).then(function (ok) {
        if (ok) return;
        sendLabel(
          (OWN_WAY ? "Not sent (" + sendBtn.title + ")" : "Chat unreachable") +
            ": saved in your comments",
          4000
        );
      });
    }

    // `edit` is a waiting note to change instead of adding one; `key` is the
    // unfinished note it goes on with, else the one kept for this spot.
    function openComposer(sel_info, edit, key) {
      hideBtn();
      // a page that changes in place may change under the open box (Back)
      var on = { permalink: permalink(), title: title() };
      key =
        key ||
        DRAFT_KEY +
          (TRANSPORT ? ORIGIN : "") +
          on.permalink +
          "|" +
          (edit
            ? noteKey(edit)
            : fnv1a(
                [
                  sel_info.kind || "",
                  sel_info.prefix,
                  sel_info.quote,
                  sel_info.suffix,
                ].join("|")
              ));
      var draft = kept(key);
      // The box gives none; one kept with a kind keeps it.
      var intent = (edit && edit.intent) || DEFAULT_INTENT;

      showModal(
        '<button type="button" id="blog-annot-cancel" aria-label="Close">×</button>' +
          "<blockquote>" +
          escapeHtml(sel_info.quote) +
          "</blockquote>" +
          '<textarea id="blog-annot-text" placeholder="What about this line?"></textarea>' +
          '<div id="blog-annot-said" role="status"></div>' +
          '<div class="blog-annot-row">' +
          '<button type="button" class="blog-annot-primary" id="blog-annot-send-one" title="' +
          (IS_MAC ? "⌘" : "Ctrl") +
          '+Enter, or Enter twice">Send</button>' +
          "</div>"
      );

      var ta = byId("blog-annot-text");
      var said = byId("blog-annot-said");
      ta.value = draft ? draft.text : (edit && edit.comment) || "";
      if (draft) said.textContent = "Unfinished from before, not sent yet.";
      var saved = false;
      rememberNote = function () {
        if (saved) return; // late words of a note that has gone
        var text = ta.value;
        var nothing = edit ? text === (edit.comment || "") : !text.trim();
        if (nothing) {
          keep(key, null);
          draft = null;
        } else if (!draft || draft.text !== text) {
          draft = {
            permalink: on.permalink,
            origin: TRANSPORT ? ORIGIN : undefined,
            sel: sel_info,
            edit: edit ? noteKey(edit) : "",
            text: text,
          };
          said.textContent = keep(key, draft) ? "" : NO_ROOM;
        }
        if (!ta.isConnected) countNotes();
      };
      ["input", "change", "compositionend"].forEach(function (type) {
        ta.addEventListener(type, rememberNote);
      });
      if (GIVEN.onBox) GIVEN.onBox(card); // before the focus: a wrap would blur it
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);

      function finish() {
        saved = true;
        keep(key, null);
        hideModal();
        refreshPill();
      }
      // The words are only here: the box stays until they are somewhere else.
      function notSaved() {
        said.textContent =
          "Not sent: this browser's storage is full or blocked. Your words " +
          "are still here. Copy them, or make room and press Send again.";
      }

      // Kept first, then sent, so what goes wrong on the way loses no word.
      function send() {
        if (saved || waitsForWords(ta, send)) return;
        if (!ta.value.trim()) {
          said.textContent = "Nothing to send yet: write a comment first.";
          return ta.focus();
        }
        function isIt(b) {
          return edit && noteKey(b) === noteKey(edit);
        }
        var closed = !OWN_WAY && loadNotes(HANDLED_KEY).filter(isIt)[0];
        if (
          closed &&
          !reopenByHand(closed, { comment: ta.value, intent: intent })
        )
          return notSaved();
        var list = loadBuffer();
        var a = (closed || !sending) && list.filter(isIt)[0];
        if (a) {
          a.comment = ta.value;
          a.edited = new Date().toISOString();
          delete a.batch;
        } else {
          // An edited note that was sent meanwhile goes on as a new one.
          a = noteFrom(sel_info, ta.value, intent, on);
          list.push(a);
        }
        // A transport sends nothing by itself, so this is not left for later.
        if (!TRANSPORT) a.toChat = true;
        if (!saveBuffer(list, true)) return notSaved();
        finish();
        sendKept(a);
        var s = window.getSelection();
        if (s && s.removeAllRanges) s.removeAllRanges();
      }

      byId("blog-annot-cancel").onclick = hideModal;
      byId("blog-annot-send-one").onclick = send;
      composerKeys = { send: send, cancel: hideModal };

      var prevText = ta.value;
      var lastEnterAt = null;
      // With a transport only two presses of the key count: the page can put
      // line breaks in this box (execCommand), and must not be able to send.
      var lastPress = null;
      var pressedTwice = !TRANSPORT;
      if (TRANSPORT)
        ta.addEventListener("keydown", function (e) {
          var enter = e.key === "Enter" && !e.repeat && !e.isComposing;
          var now = Date.now();
          pressedTwice =
            enter && lastPress !== null && now - lastPress <= ENTER_SAVE_MS;
          lastPress = enter ? now : null;
        });
      // Composing input (phone keyboards, some dictation) is judged too: it
      // can only trigger a send by appending trailing newlines.
      ta.addEventListener("input", function (e) {
        var next = ta.value;
        // a paste or a drop that ends in a blank line is text, not Enter-Enter
        if (/^insertFrom(Paste|Drop)/.test(e.inputType || "")) {
          prevText = next;
          lastEnterAt = null;
          return;
        }
        var atEnd =
          ta.selectionStart === next.length && ta.selectionEnd === next.length;
        var step = noteEnterStep(
          prevText,
          next,
          atEnd,
          lastEnterAt,
          Date.now()
        );
        prevText = next;
        lastEnterAt = step.lastAt;
        if (step.save && pressedTwice) {
          ta.value = next.replace(/\s+$/, "");
          send();
        }
      });
    }

    stop = function () {
      setMore(false);
      hideBtn();
      closePop();
      hideModal();
    };

    // ---------------------------------------------------------- review flow
    var OWNER = owner();

    // Clipboard write with the execCommand fallback; resolves or rejects.
    function copyText(text) {
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        put(ta);
        ta.select();
        var ok = false;
        try {
          ok = document.execCommand("copy");
        } catch (e) {
          ok = false;
        }
        ta.remove();
        return ok
          ? Promise.resolve()
          : Promise.reject(new Error("copy failed"));
      }
      if (navigator.clipboard && navigator.clipboard.writeText)
        return navigator.clipboard.writeText(text).then(null, fallback);
      return fallback();
    }

    // The buffer as a reader pastes it to Igor: page link first, then each
    // note under its quote, one block per page.
    function readableNotes(list) {
      return reviewBatches(list)
        .map(function (batch) {
          var head =
            "Comments on " +
            batch.body.page_url +
            (batch.body.title ? " (" + batch.body.title + ")" : "");
          var lines = batch.items.map(function (a, i) {
            return (
              i +
              1 +
              ". " +
              kindTag(a) +
              '"' +
              a.quote +
              '"' +
              (a.comment ? "\n   " + a.comment : "")
            );
          });
          return head + "\n\n" + lines.join("\n");
        })
        .join("\n\n");
    }

    openBtn.onclick = openReview;

    // A closed list on the Review card: the page's sent notes, or its handled
    // ones with Larry's line and the way back.
    function foldHtml(label, list) {
      if (!list.length) return "";
      return (
        '<details class="blog-annot-fold"><summary>' +
        label +
        " (" +
        list.length +
        ")</summary><ul>" +
        list
          .map(function (a) {
            var s = a.outcome;
            return (
              "<li>" +
              escapeHtml(a.quote.slice(0, 90)) +
              (a.quote.length > 90 ? "…" : "") +
              "<br><i>" +
              escapeHtml(a.comment || "(no comment)") +
              "</i>" +
              (s
                ? "<br>" +
                  (s.state === "wont" ? "<b>Won't do:</b> " : "<b>✓</b> ") +
                  escapeHtml(s.what || "") +
                  (s.commit
                    ? " <code>" + escapeHtml(s.commit.slice(0, 9)) + "</code>"
                    : "") +
                  '<br><button type="button" class="blog-annot-ghost" data-reopen="' +
                  noteId(a) +
                  '">Reopen</button><button type="button" class="blog-annot-ghost" data-edit="' +
                  noteId(a) +
                  '">Edit</button>'
                : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul></details>"
      );
    }

    // The page's unfinished notes, each a tap from going on.
    function draftsHtml(list) {
      if (!list.length) return "";
      return (
        '<details class="blog-annot-fold" open><summary>Unfinished (' +
        list.length +
        ")</summary><ul>" +
        list
          .map(function (d, i) {
            return (
              "<li>" +
              escapeHtml(d.sel.quote.slice(0, 90)) +
              (d.sel.quote.length > 90 ? "…" : "") +
              "<br><i>" +
              escapeHtml(d.text) +
              '</i><br><button type="button" class="blog-annot-ghost" data-draft="' +
              i +
              '">Go on</button><button type="button" class="blog-annot-ghost" data-drop="' +
              i +
              '">Discard</button></li>'
            );
          })
          .join("") +
        "</ul></details>"
      );
    }
    function wireDrafts(list) {
      list.forEach(function (d, i) {
        card.querySelector('[data-draft="' + i + '"]').onclick = function () {
          var edit = loadBuffer()
            .concat(loadNotes(HANDLED_KEY))
            .filter(function (a) {
              return d.edit && noteKey(a) === d.edit;
            })[0];
          openComposer(edit || d.sel, edit, d.key);
        };
        card.querySelector('[data-drop="' + i + '"]').onclick = function () {
          keep(d.key, null);
          countNotes();
          openReview();
        };
      });
    }

    function openReview() {
      var list = toSend();
      var half = drafts();
      var page = shownText();
      var sent = OWN_WAY ? [] : loadNotes(SENT_KEY).filter(onPage);
      var done = OWN_WAY ? [] : loadNotes(HANDLED_KEY).filter(onPage);
      var items = list.length
        ? list
            .map(function (a, i) {
              return (
                "<li><b>" +
                (i + 1) +
                ".</b> " +
                escapeHtml(kindTag(a)) +
                escapeHtml(a.quote.slice(0, 90)) +
                (a.quote.length > 90 ? "…" : "") +
                "<br><i>" +
                escapeHtml(a.comment || "(no comment)") +
                "</i>" +
                (a.batch && !sending
                  ? '<br><b>Not sent</b> <button type="button" class="blog-annot-ghost" data-retry>Retry</button>'
                  : "") +
                (onPage(a) && !locate(page, a)
                  ? "<br><small>This text is no longer on the page.</small>"
                  : "") +
                "</li>"
              );
            })
            .join("")
        : "<li>Nothing captured yet.</li>";
      // Those that were never tried (reopened, or added by a tool) go from here
      // when the bar has no Send. One that was tried has its Retry.
      var all =
        folded &&
        !sending &&
        list.some(function (a) {
          return !a.batch;
        })
          ? '<button type="button" class="blog-annot-primary" id="blog-annot-send-all">Send ' +
            list.length +
            (list.length === 1 ? " comment" : " comments") +
            "</button>"
          : "";

      showModal(
        "<b>Comments (" +
          list.length +
          ")</b>" +
          '<ul id="blog-annot-list">' +
          items +
          "</ul>" +
          draftsHtml(half) +
          foldHtml("Sent", sent) +
          foldHtml("Handled", done) +
          '<div class="blog-annot-row">' +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-clear">Clear all</button>' +
          (OWNER
            ? '<button type="button" class="blog-annot-ghost" id="blog-annot-copy">Copy to clipboard</button>'
            : '<button type="button" class="blog-annot-primary" id="blog-annot-copy">Copy for Igor</button>') +
          (GISTS && (OWNER || lsGet(TOKEN_KEY))
            ? '<button type="button" class="blog-annot-' +
              (all ? "ghost" : "primary") +
              '" id="blog-annot-gist">Upload to gist</button>'
            : "") +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-close">Close</button>' +
          all +
          "</div>" +
          '<div id="blog-annot-note"></div>'
      );

      var note = byId("blog-annot-note");
      byId("blog-annot-close").onclick = hideModal;
      wireDrafts(half);
      if (all)
        byId("blog-annot-send-all").onclick = function () {
          hideModal();
          sendToLarry();
        };
      card.querySelectorAll("[data-retry]").forEach(function (b) {
        b.onclick = function () {
          hideModal();
          sendToLarry(false, function (a) {
            return a.batch;
          });
        };
      });
      done.forEach(function (a) {
        card.querySelector('[data-reopen="' + noteId(a) + '"]').onclick =
          function () {
            reopenByHand(a);
            openReview();
          };
        card.querySelector('[data-edit="' + noteId(a) + '"]').onclick =
          function () {
            openComposer(a, a);
          };
      });

      byId("blog-annot-clear").onclick = function () {
        if (!confirm("Discard all " + list.length + " annotations?")) return;
        dropNotes(list);
        refreshPill();
        hideModal();
      };

      byId("blog-annot-copy").onclick = function () {
        copyText(OWNER ? payloadJson(list) : readableNotes(list)).then(
          function () {
            note.textContent = OWNER
              ? "Copied " + list.length + " annotations."
              : "Copied " +
                list.length +
                " notes with the page link. Paste them to Igor.";
          },
          function () {
            note.textContent = "Copy failed. Select the text by hand.";
          }
        );
      };

      var gistBtn = byId("blog-annot-gist");
      if (gistBtn)
        gistBtn.onclick = function () {
          if (!list.length) {
            note.textContent = "Nothing to upload.";
            return;
          }
          uploadGist(list, note);
        };
    }

    // ------------------------------------------------------ send to Larry
    function refreshLarry() {
      if (!LARRY || !live) return Promise.resolve();
      if (TRANSPORT) return askTransport();
      if (THREAD) return flushToCockpit();
      askStates();
      return fetch(LARRY + "/larry/status", { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("status " + res.status);
          return res.json();
        })
        .then(function (s) {
          setDot(s && s.state ? s.state : "down", s);
          offerConnect(false);
          // after the states: a note he closed meanwhile does not go to him
          return asking.then(flushToCockpit);
        })
        .catch(function () {
          setDot("unreachable");
          offerConnect(true);
        });
    }

    // How its link to Larry is, from a loader that can say. It is told nothing.
    function askTransport() {
      if (!TRANSPORT.status) return Promise.resolve();
      return carried("status").then(
        function (s) {
          setDot(s.state || "answered", s);
        },
        function () {} // carried has said so
      );
    }

    // Larry's address is known: at the start, or once it was typed.
    function watchLarry() {
      refreshLarry();
      var again = setInterval(refreshLarry, 60000);
      undo.push(function () {
        clearInterval(again);
      });
      api.refreshLarry = refreshLarry;
    }
    function useCockpit(origin) {
      saveCockpit(origin);
      LARRY = origin;
      fold();
      talkRender();
      countNotes();
      watchLarry();
    }

    // One POST per page: the buffer can span pages, and each review lands on
    // its own page's thread. An id derived from the batch lets the Cockpit
    // recognize a resend whose first answer was lost.
    // It knows that by the batch's id alone, so notes once tried together go
    // together again (markTried): a note that joined since goes by itself.
    function reviewBatches(list) {
      var groups = {};
      var order = [];
      list.forEach(function (a) {
        var key = (a.origin || ORIGIN) + "|" + (a.permalink || permalink());
        if (a.batch) key += "|" + a.batch;
        // a page's own thread, and a transport, take their notes one at a time
        if (OWN_WAY) key += "|" + noteKey(a);
        if (!groups[key]) {
          groups[key] = [];
          order.push(key);
        }
        groups[key].push(a);
      });
      return order.map(function (key) {
        var items = groups[key];
        var first = items[0];
        var path = first.permalink || permalink();
        var annotations = items.map(function (a) {
          return {
            id: noteId(a),
            // which closing it undoes, so a reopened note is not taken for a
            // resend of the first one
            reopened: a.reopened,
            quote: a.quote || "",
            prefix: a.prefix || "",
            suffix: a.suffix || "",
            selector: a.selector,
            match: a.match,
            matches: a.matches,
            intent: a.intent || DEFAULT_INTENT,
            note: a.comment || "",
          };
        });
        return {
          items: items,
          path: path,
          body: {
            id: first.batch || "blog-" + fnv1a(key + JSON.stringify(annotations)),
            permalink: SITE_URL ? SITE_URL + path : "",
            page_url: (first.origin || ORIGIN) + path,
            source_repo: first.source_repo,
            source_path: first.source_repo && first.source,
            branch: String(first.branch || window.__GIT_BRANCH__ || ""),
            title: first.title || "",
            annotations: annotations,
            // this page's own; undefined (left out) for another page's notes
            aliases:
              path === permalink() && ALIASES.length ? ALIASES : undefined,
          },
        };
      });
    }

    // The batches for `list`, each note marked with its own before it is
    // tried: the page may be gone before the answer comes.
    function markTried(list) {
      var batches = reviewBatches(list);
      var ids = {};
      batches.forEach(function (batch) {
        batch.items.forEach(function (a) {
          ids[noteKey(a)] = a.batch = batch.body.id;
        });
      });
      saveBuffer(
        loadBuffer().map(function (a) {
          if (ids[noteKey(a)]) a.batch = ids[noteKey(a)];
          return a;
        }),
        true
      );
      return batches;
    }

    // `quiet` (FOR TOOLS): no prompt and no card; resolves to
    // {ok, count} or {error}. `only(note)`: which of the notes go, else all.
    function sendToLarry(quiet, only) {
      if (sending)
        return Promise.resolve({ error: "a send is already under way" });
      var list = only ? toSend().filter(only) : toSend();
      if (!list.length) {
        sendLabel("Nothing to send", 1500);
        return Promise.resolve({ error: "there are no comments to send" });
      }
      // Off the tailnet with no saved address, ask for one once. Cancel
      // means "use the gist"; a bad address sends nothing.
      // A reader with no Larry and no token: nothing to send to, so the
      // review card with Copy for Igor.
      if (!LARRY && !(GISTS && lsGet(TOKEN_KEY)) && (quiet || !OWNER)) {
        if (quiet)
          return Promise.resolve({
            error: "Larry isn't connected in this browser",
          });
        openReview();
        byId("blog-annot-note").textContent =
          "Larry isn't connected in this browser. Copy your notes and send them to Igor.";
        return Promise.resolve();
      }
      if (!LARRY && !SAME_HOST && OWNER && !quiet) {
        var typed = window.prompt(
          "Cockpit address for Send to Larry (https://…), saved in this " +
            "browser." +
            (GISTS ? " Cancel to send to a secret gist instead." : ""),
          DEFAULT_COCKPIT
        );
        if (typed && typed.trim()) {
          var origin = cockpitOrigin(typed);
          if (!origin) {
            openReview();
            byId("blog-annot-note").textContent =
              "Not a Cockpit address, so nothing was sent. Your notes are kept.";
            return Promise.resolve();
          }
          useCockpit(origin);
        }
      }
      // Gists only off the tailnet, and only once the Cockpit fails: the
      // token is asked for then, at most once per Send.
      var token = null;
      var asked = false;
      var cockpitDown = !LARRY;
      var why = "";
      function gist(batch, why) {
        if (!GISTS)
          return Promise.reject(new Error(why || "Larry isn't connected"));
        if (!asked) {
          asked = true;
          token = OWNER && !quiet ? getToken() : lsGet(TOKEN_KEY);
        }
        if (!token)
          return Promise.reject(
            new Error(
              (why ? why + ", and no" : "No") +
                " GitHub token, so nothing was sent"
            )
          );
        return postGist(token, batch.path, reviewBatchJson(batch));
      }
      var deliver = SAME_HOST
        ? deliverToCockpit
        : function (batch) {
            if (cockpitDown) return gist(batch, why);
            return deliverToCockpit(batch).catch(function (err) {
              // Unreachable, CORS, timeout or an error reply: stop trying
              // the Cockpit for this Send and use the gist for the rest.
              cockpitDown = true;
              why = err.message || String(err);
              return gist(batch, why);
            });
          };
      sending = true;
      sendBtn.disabled = true;
      sendLabel("Sending…");
      var sent = [];
      var failed = [];
      var errors = [];
      underWay = markTried(list)
        .reduce(function (chain, batch) {
          return chain.then(function () {
            return deliver(batch)
              .then(function () {
                batch.items.forEach(function (a) {
                  sent.push(a);
                  addSent(a);
                });
              })
              .catch(function (err) {
                failed = failed.concat(batch.items);
                errors.push(err.message || String(err));
              });
          });
        }, Promise.resolve())
        .then(function () {
          // Only what was delivered leaves the buffer; a note saved
          // while the send was in flight stays too.
          dropNotes(sent);
          sending = false;
          refreshPill();
          sendLabel();
          refreshLarry();
          if (!failed.length) {
            sendLabel("Sent ✓", 2000);
            return { ok: true, count: list.length };
          }
          if (quiet)
            return {
              error:
                failed.length +
                " of " +
                list.length +
                " not sent, and kept: " +
                errors.join("; "),
            };
          // never over a note being written
          if (composerKeys) {
            sendLabel("Not sent: kept in your comments", 4000);
            return;
          }
          openReview();
          byId("blog-annot-note").textContent =
            "Send to Larry failed (" +
            errors.join("; ") +
            "). Your notes are kept: " +
            (GISTS ? "upload a gist or copy them instead." : "send them again later.");
        });
      return underWay;
    }

    function noteKey(a) {
      return a.ts + "|" + a.quote;
    }
    // The kind as people read it: nothing when it is the default.
    function kindOf(a) {
      return a.intent && a.intent !== DEFAULT_INTENT ? a.intent : "";
    }
    function kindTag(a) {
      return kindOf(a) && "[" + kindOf(a) + "] ";
    }

    // NOTES GO STRAIGHT TO CHAT (Igor 2026-11-22: "If there's no chat, it
    // should just save to the list. Otherwise it should go straight to
    // chat"): a note sent from its box is kept with toChat and posted at once
    // to the page's thread, the one the chat panel shows. One that could not
    // go stays listed and goes when the Cockpit answers again (status or chat
    // poll). Quiet: no gist, no card, no prompt. A note without toChat (added
    // by a tool, reopened) waits for the reader's own Send.
    function flushToCockpit() {
      if (!LARRY || sending || !live) return Promise.resolve(false);
      var list = loadBuffer().filter(function (a) {
        return a.toChat;
      });
      if (!list.length) return Promise.resolve(true);
      return sendToChat(list);
    }
    // These saved notes, to the page's thread. False when one did not go.
    function sendToChat(list) {
      if (sending) return Promise.resolve(false);
      sending = true;
      refreshPill();
      sendLabel("Sending…");
      var sent = [];
      var ok = true;
      var why = ""; // on the button's tooltip
      underWay = markTried(list)
        .reduce(function (chain, batch) {
          return chain.then(function () {
            return deliverToCockpit(batch).then(
              function () {
                batch.items.forEach(function (a) {
                  sent.push(a);
                  addSent(a);
                });
              },
              function (err) {
                ok = false;
                why = (err && err.message) || String(err);
              }
            );
          });
        }, Promise.resolve())
        .then(function () {
          dropNotes(sent);
          sending = false;
          refreshPill();
          sendBtn.title = why;
          if (ok) sendLabel("Sent to chat ✓", 2000);
          else sendLabel();
          if (!ok) {
            offerConnect(true);
            return false;
          }
          offerConnect(false);
          if (!chatPanel.hidden) chatPoll();
          return true;
        });
      return underWay;
    }
    api.flushToCockpit = flushToCockpit;

    function deliverToCockpit(batch) {
      if (THREAD) {
        var a = batch.items[0];
        return Promise.resolve(
          THREAD.send({
            id: batch.body.id,
            kind: a.kind || "text",
            quote: a.quote,
            intent: a.intent || DEFAULT_INTENT,
            note: a.comment || "",
            permalink: batch.path,
          })
        );
      }
      if (TRANSPORT) {
        var note = batch.items[0];
        return postChat({
          id: batch.body.id,
          text: noteText(note),
          page_url: batch.body.page_url,
          title: note.title,
        });
      }
      var init = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch.body),
      };
      // An address can hang instead of failing; cap it so the notes don't
      // wait on it. One that lands late is known by its id.
      if (window.AbortSignal && AbortSignal.timeout)
        init.signal = AbortSignal.timeout(COCKPIT_TIMEOUT_MS);
      return fetch(LARRY + "/blog-review", init).then(function (res) {
        if (!res.ok) throw new Error("Cockpit returned " + res.status);
      });
    }

    // Where a note was made, for a message that has no fields for it: tag names
    // and counts only (an id or a class can be private), then a few words of
    // the text on each side.
    function placeText(a) {
      if (!a.selector) return "";
      function words(text, cut) {
        return String(text || "")
          .replace(cut, "")
          .replace(/["“”]/g, "'")
          .replace(/\s+/g, " ")
          .trim();
      }
      // a full-length piece begins, or ends, in the middle of a word
      var before = words(
        a.prefix,
        String(a.prefix).length < CTX ? "" : /^\S*\s/
      );
      var after = words(a.suffix, String(a.suffix).length < CTX ? "" : /\s\S*$/);
      return (
        "Place: " +
        a.selector +
        (a.match ? ", match " + a.match + " of " + a.matches : "") +
        (before ? ', after "' + before + '"' : "") +
        (after ? ', before "' + after + '"' : "")
      );
    }

    // A note as a chat message, in the words of docs/page-comments.md. The
    // Cockpit takes 4000 characters, so a long quote gives way to the note, and
    // the place to both.
    function noteText(a) {
      var quote = String(a.quote || "").replace(/\s+/g, " ").trim();
      if (quote.length > 1500) quote = quote.slice(0, 1500) + "…";
      var text =
        kindTag(a) +
        '"' +
        quote +
        '"' +
        (a.comment ? " — " + a.comment.trim() : "");
      var place = placeText(a);
      return place && text.length + place.length < 4000
        ? text + "\n" + place
        : text;
    }

    // One page's batch as the review.json a Send writes to its own gist:
    // the "Upload to gist" shape (so scripts/blog_review.py reads it as is)
    // plus the fields a watcher needs. See SEND TO LARRY above.
    function reviewBatchJson(batch) {
      var first = batch.items[0];
      var sentAt = new Date().toISOString();
      return JSON.stringify(
        {
          schema: "blog-review-batch/1",
          batch_id: batch.body.id,
          via: "send",
          permalink: batch.path,
          origin: first.origin || ORIGIN,
          title: first.title || "",
          url: batch.body.page_url,
          page_url: batch.body.page_url,
          site_url: batch.body.permalink,
          source_repo: first.source_repo,
          source_path: first.source || "",
          branch: first.branch,
          created: sentAt,
          version: first.version || null,
          annotations: batch.items.map(withId),
        },
        null,
        2
      );
    }

    sendBtn.onclick = function () {
      sendToLarry();
    };
    api.sendToLarry = sendToLarry;

    // ------------------------------------------------ tools (FOR TOOLS)
    function noteId(a) {
      return "n" + fnv1a(noteKey(a));
    }
    // As a gist or the clipboard carries it, so it can be closed by its id too.
    function withId(a) {
      return Object.assign({ id: noteId(a) }, a);
    }
    // A page's name at the Cockpit, for its thread and its notes' states.
    function pageAddress(path) {
      return (SITE_URL || ORIGIN) + path;
    }
    function waiting(id) {
      return loadBuffer().filter(function (a) {
        return onPage(a) && (id === undefined || noteId(a) === id);
      });
    }
    // Runs `act` on the waiting note `id`, unless a send has hold of it.
    function onNote(id, act) {
      var a = waiting(String(id))[0];
      if (!a) return { error: "no waiting comment " + id + " on this page" };
      if (sending) return { error: "a send is already under way" };
      return act(a);
    }
    var NOT_SAVED = { error: "could not save: storage is full or blocked" };

    // Comments coming on also sends any note left waiting for the chat,
    // which a tool must not set off: null when they are on, or {error}.
    function turnOn() {
      if (live) return null;
      var queued = loadBuffer().some(function (a) {
        return a.toChat;
      });
      if (queued)
        return {
          error:
            "an earlier comment is waiting to go to the chat, and turning " +
            "Comments on would send it: turn them on by hand first",
        };
      api.set(true);
      return null;
    }

    tools = {
      list: function () {
        return waiting().map(function (a) {
          return {
            id: noteId(a),
            page: pageAddress(a.permalink || permalink()),
            quote: a.quote,
            note: a.comment || "",
            intent: a.intent || DEFAULT_INTENT,
          };
        });
      },
      add: function (want) {
        want = want || {};
        var note = typeof want.note === "string" ? want.note.trim() : "";
        if (!note) return { error: "the note is empty" };
        var intent = want.intent || DEFAULT_INTENT;
        if (INTENTS.indexOf(intent) < 0)
          return { error: "intent is one of " + INTENTS.join(", ") };
        var page = shownText();
        var range = findQuote(page, { quote: want.quote });
        if (!range) return { error: "that text is not on the page" };
        if (page.hits > 1)
          return {
            error:
              "that text is on the page " +
              page.hits +
              " times: quote more of it",
          };
        var sel_info = selectorFromRange(range);
        if (!sel_info) return { error: "that text cannot be quoted" };
        var entry = noteFrom(sel_info, note, intent);
        // Ids come from the time and the quote: keep two quick ones apart.
        for (var t = Date.now(); waiting(noteId(entry)).length;)
          entry.ts = new Date(++t).toISOString();
        var off = turnOn();
        if (off) return off;
        if (!saveBuffer(loadBuffer().concat([entry]), true)) return NOT_SAVED;
        refreshPill();
        return { ok: true, id: noteId(entry) };
      },
      edit: function (id, change) {
        var note =
          change && typeof change.note === "string" ? change.note.trim() : "";
        if (!note) return { error: "the note is empty" };
        return onNote(id, function (a) {
          var list = loadBuffer();
          list.forEach(function (b) {
            if (noteKey(b) !== noteKey(a)) return;
            b.comment = note;
            b.edited = new Date().toISOString();
            delete b.batch;
          });
          if (!saveBuffer(list, true)) return NOT_SAVED;
          closePop();
          refreshPill();
          return { ok: true };
        });
      },
      remove: function (id) {
        return onNote(id, function (a) {
          return deleteNote(a, true) ? { ok: true } : NOT_SAVED;
        });
      },
      show: function (id) {
        return onNote(id, function (a) {
          var off = turnOn();
          if (off) return off;
          drawMarks();
          var b = bubbles[noteKey(a)];
          if (!b)
            return {
              error: "its text is not showing: gone, or in a folded section",
            };
          b.scrollIntoView({ block: "center" });
          openPop(a, false, b);
          return { ok: true };
        });
      },
      send: function () {
        return sendToLarry(true);
      },
      chat: function () {
        if (!LARRY)
          return Promise.resolve({
            error: "Larry isn't connected in this browser",
          });
        followPage();
        return (
          THREAD
            ? Promise.resolve(THREAD.read())
            : readChat()
        ).then(
          function (out) {
            return {
              messages: (out.messages || []).map(function (m) {
                return {
                  author: String(m.who || ""),
                  time: m.ts || null,
                  text: String(m.text || ""),
                };
              }),
            };
          },
          function (err) {
            return { error: err.message || String(err) };
          }
        );
      },
    };
    if (LARRY) watchLarry();

    // ------------------------------------------------------------- connect
    // Pairing (Cockpit story 196): the page asks the Cockpit for a challenge
    // (bound to this origin), Igor types it into the Cockpit's "Pair a page"
    // and types the 6-digit number it shows back here. The number goes only
    // in a POST body; on success the address is saved as the fragment saves it.
    function pairPost(base, path, body) {
      // Off the tailnet the Cockpit never answers: give up after
      // COCKPIT_TIMEOUT_MS rather than hang the card.
      var ctl =
        typeof AbortController === "function" ? new AbortController() : null;
      var timer = ctl
        ? setTimeout(function () {
            ctl.abort();
          }, COCKPIT_TIMEOUT_MS)
        : null;
      return fetch(base + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: ctl ? ctl.signal : undefined,
      })
        .then(function (res) {
          return res.json().then(
            function (j) {
              return { status: res.status, body: j || {} };
            },
            function () {
              return { status: res.status, body: {} };
            }
          );
        })
        .finally(function () {
          clearTimeout(timer);
        });
    }

    function connectNote(text) {
      var n = byId("blog-annot-note");
      if (n) n.textContent = text;
    }

    // What Copy puts on the clipboard: the code plus what to do with it, so a
    // paste into chat explains itself.
    function pairInstructions(host, code) {
      return (
        "Pair " +
        host +
        " with Larry: code " +
        code +
        ". In the Cockpit, open Pair a page (footer link) and type " +
        code +
        ", then type the number it shows back on the page."
      );
    }

    function connectOpen() {
      showModal(
        "<b>Connect to Larry</b>" +
          '<div id="blog-annot-pair-addr"><p>Cockpit address:</p>' +
          '<input id="blog-annot-pair-origin" type="url" autocomplete="off" ' +
          'spellcheck="false" placeholder="https://…" style="width:100%;' +
          'box-sizing:border-box;padding:8px;font:inherit"></div>' +
          '<div id="blog-annot-pair-step" hidden><p>In the Cockpit, open Pair a page and enter:</p>' +
          '<div style="display:flex;align-items:center;gap:12px;margin:4px 0 10px">' +
          '<span id="blog-annot-pair-ch" style="font:700 28px ui-monospace,monospace;' +
          'letter-spacing:.2em"></span>' +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-pair-copy" ' +
          'aria-label="Copy code with instructions">Copy</button></div>' +
          '<input id="blog-annot-pair-code" inputmode="numeric" autocomplete="one-time-code" ' +
          'pattern="[0-9 ]*" placeholder="Number from the Cockpit" style="width:100%;box-sizing:border-box;' +
          'padding:8px;font:600 20px ui-monospace,monospace;letter-spacing:.2em"></div>' +
          '<div class="blog-annot-row">' +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-pair-cancel">Cancel</button>' +
          '<button type="button" class="blog-annot-primary" id="blog-annot-pair-go">Next</button>' +
          "</div>" +
          '<div id="blog-annot-note" aria-live="polite"></div>'
      );
      var base = "";
      var challenge = "";
      var busy = false;
      var go = byId("blog-annot-pair-go");
      var addr = byId("blog-annot-pair-origin");
      var codeIn = byId("blog-annot-pair-code");
      byId("blog-annot-pair-cancel").onclick = hideModal;
      byId("blog-annot-pair-copy").onclick = function () {
        var b = byId("blog-annot-pair-copy");
        copyText(pairInstructions(location.hostname, challenge)).then(
          function () {
            b.textContent = "Copied";
          },
          function () {
            connectNote("Couldn't copy. Select the code instead.");
          }
        );
      };

      function start(origin) {
        busy = true;
        connectNote("…");
        return pairPost(origin, "/pair/start", {})
          .then(function (r) {
            if (r.status !== 200 || !r.body.challenge) throw new Error();
            base = origin;
            challenge = String(r.body.challenge);
            byId("blog-annot-pair-addr").hidden = true;
            byId("blog-annot-pair-step").hidden = false;
            byId("blog-annot-pair-ch").textContent =
              challenge;
            go.textContent = "Pair";
            connectNote("");
            codeIn.focus();
          })
          .catch(function () {
            connectNote("Can't reach the Cockpit. Are you on Tailscale?");
          })
          .then(function () {
            busy = false;
          });
      }

      function redeem() {
        var code = String(codeIn.value || "").replace(/\D/g, "");
        if (code.length !== 6) {
          connectNote("Type the 6-digit number.");
          return;
        }
        busy = true;
        connectNote("…");
        pairPost(base, "/pair/redeem", { challenge: challenge, code: code })
          .then(function (r) {
            if (r.status === 200 && r.body.ok) {
              saveCockpit(base);
              lsSet(OWNER_KEY, "1");
              // Reload so the health dot, Send and an open chat all pick it up.
              window.location.reload();
              return;
            }
            connectNote(
              r.status === 429
                ? "Too many tries. Wait a minute."
                : "Wrong or expired number. Connect again for a new challenge."
            );
          })
          .catch(function () {
            connectNote("Can't reach the Cockpit. Are you on Tailscale?");
          })
          .then(function () {
            busy = false;
          });
      }

      go.onclick = function () {
        if (busy) return;
        if (challenge) return redeem();
        var origin = cockpitOrigin(addr.value);
        if (!origin) {
          connectNote("Not a Cockpit address (https on a tailnet name).");
          return;
        }
        start(origin);
      };
      [addr, codeIn].forEach(function (el) {
        el.addEventListener("keydown", function (e) {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            go.onclick();
          }
        });
      });
      // A saved address that doesn't answer falls back to the published one.
      var fallback = cockpitOrigin(DEFAULT_COCKPIT);
      var preset = LARRY || fallback;
      addr.value = preset;
      if (!preset) return addr.focus();
      start(preset).then(function () {
        if (challenge || preset === fallback || !fallback) return;
        addr.value = fallback;
        start(fallback);
      });
    }

    // Connect shows with no Cockpit, and comes back when the saved one stops
    // answering (igor2-88g.1652): otherwise a stale address leaves only a red
    // dot and no way to pair. Never on the tailnet, where the Cockpit is this host.
    // Copy beside Send comes and goes with it, there too: with Larry out of
    // reach it is the only way to send the words on.
    function offerConnect(on) {
      var ways = ["blog-annot-chat-copy"];
      if (!SAME_HOST) ways.push("blog-annot-connect", "blog-annot-chat-connect");
      ways.forEach(function (id) {
        var el = byId(id);
        if (el) el.hidden = !(on || !LARRY);
      });
    }

    var connectBtn = byId("blog-annot-connect");
    if (connectBtn) connectBtn.onclick = connectOpen;
    if (!TRANSPORT) api.connect = connectOpen;

    // ---------------------------------------------------- connection check
    // See CONNECTION CHECK. Each step lands as a line as it finishes; the
    // report goes to the clipboard, or to this page's chat thread when the
    // saved Cockpit answered.
    function checkOpen() {
      followPage();
      showModal(
        "<b>Connection check</b>" +
          '<ul id="blog-annot-check-list" style="margin:10px 0 0;padding:0;' +
          'list-style:none;font-size:13px;overflow-wrap:anywhere"></ul>' +
          '<div class="blog-annot-row">' +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-check-copy" disabled>Copy report</button>' +
          '<button type="button" class="blog-annot-primary" id="blog-annot-check-send" disabled>Send report to Larry</button>' +
          '<button type="button" class="blog-annot-ghost" id="blog-annot-check-close">Close</button>' +
          "</div>" +
          '<div id="blog-annot-note" aria-live="polite">Checking…</div>'
      );
      var list = byId("blog-annot-check-list");
      var copyBtn = byId("blog-annot-check-copy");
      var sendBtn = byId("blog-annot-check-send");
      var note = byId("blog-annot-note");
      byId("blog-annot-check-close").onclick = hideModal;
      var report = "";
      return connectionCheck({
        stored: lsGet(COCKPIT_KEY),
        sameHost: SAME_HOST,
        host: HOST,
        fallback: DEFAULT_COCKPIT,
        page: CHAT_PAGE.permalink || CHAT_PAGE.page_url,
        aliases: ALIASES,
        pageOrigin: ORIGIN,
        userAgent: navigator.userAgent,
        storage: navigator.storage || null,
        permissions: navigator.permissions || null,
        fetch: function (url, init) {
          return fetch(url, init);
        },
        now: function () {
          return Date.now();
        },
        timeoutMs: COCKPIT_TIMEOUT_MS,
        onStep: function (s) {
          if (!list.isConnected) return;
          var li = document.createElement("li");
          li.setAttribute("data-status", s.status);
          li.style.cssText =
            "padding:5px 0;border-top:1px solid #e9ecef;color:" +
            (s.status === "fail" ? "#c92a2a" : "inherit");
          var b = document.createElement("b");
          b.textContent = CHECK_MARK[s.status] + " " + s.name + ": ";
          li.appendChild(b);
          li.appendChild(document.createTextNode(s.detail));
          list.appendChild(li);
        },
      }).then(function (result) {
        report = connectionReport(result, new Date().toISOString(), chatPolls);
        if (!list.isConnected) return result;
        if (chatPolls.length) {
          var li = document.createElement("li");
          li.id = "blog-annot-check-polls";
          li.style.cssText =
            "padding:5px 0;border-top:1px solid #e9ecef;white-space:pre-wrap;" +
            "font:12px/1.4 ui-monospace,monospace";
          var b = document.createElement("b");
          b.textContent = "· Recent page-chat polls (oldest first):\n";
          li.appendChild(b);
          li.appendChild(
            document.createTextNode(chatPolls.map(chatPollLogLine).join("\n"))
          );
          list.appendChild(li);
        }
        copyBtn.disabled = false;
        // Only to the address Send and Chat already use, and only when it answered.
        var canSend = result.statusOk && !!LARRY && result.cockpit === LARRY;
        sendBtn.disabled = !canSend;
        note.textContent = canSend
          ? ""
          : "Send needs a paired Cockpit that answers. Copy the report and paste it to Larry.";
        copyBtn.onclick = function () {
          copyText(report).then(
            function () {
              note.textContent = "Report copied.";
            },
            function () {
              note.textContent = "Copy failed. Select the lines by hand.";
            }
          );
        };
        sendBtn.onclick = function () {
          sendBtn.disabled = true;
          note.textContent = "Sending…";
          var body = {
            id:
              "pc-check-" +
              Date.now().toString(36) +
              Math.random().toString(36).slice(2, 8),
            text: report,
            page_url: CHAT_PAGE.page_url,
          };
          if (CHAT_PAGE.permalink) body.permalink = CHAT_PAGE.permalink;
          if (CHAT_PAGE.title) body.title = CHAT_PAGE.title;
          if (ALIASES.length) body.aliases = ALIASES;
          return chatFetch("/page-chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }).then(
            function () {
              note.textContent = "Sent to this page's thread.";
            },
            function (err) {
              sendBtn.disabled = false;
              note.textContent =
                "Not sent (" + (err.message || err) + "). Copy it instead.";
            }
          );
        };
        return result;
      });
    }
    if (checkBtn)
      checkBtn.onclick = TRANSPORT
        ? function () {
            setDot("unknown");
            askTransport();
          }
        : checkOpen;
    if (!TRANSPORT) api.check = checkOpen;

    // The page as the chat names it (see CHAT PANEL): the permalink
    // (site.url + page.url, as Send to Larry sends it) is the thread's
    // identity. `jekyll serve` rewrites site.url to the local server, so a
    // preview gets a thread of its own, apart from the live post's.
    function chatPage() {
      return {
        page_url: ORIGIN + permalink(),
        permalink: SITE_URL ? SITE_URL + permalink() : "",
        title: title(),
        source_repo: SRC.repo,
        source_path: SRC.path,
      };
    }
    var CHAT_PAGE = chatPage();

    // A page that changes in place (the `page` setting): the chat becomes the
    // new page's, and an open panel shows its thread. What was typed stays
    // with the page it was typed on, and the box shows the new page's own.
    // An answer still on its way for the page left is dropped where it lands.
    function followPage() {
      var now = chatPage();
      if (now.page_url === CHAT_PAGE.page_url) return;
      chatRemember();
      CHAT_PAGE = now;
      chatLog.textContent = "";
      chatStatus("");
      chatSeen = {};
      chatRows = {};
      chatDayLast = "";
      chatLastId = null;
      chatFails = 0;
      chatView(null);
      chatRestore();
      countNotes();
      if (!chatPanel.hidden) chatTick();
      askStates();
    }

    // ------------------------------------------------------------ chat panel
    // A small panel for talking to Larry about THIS page (Cockpit story 171):
    // each message goes to POST /page-chat, lands on the page's own Cockpit
    // thread and wakes him like any chat; his replies on that thread show here
    // by polling GET /page-chat. Polls only while the panel is open and the
    // tab is visible; stop() closes it, so it is as inert as the rest. The
    // inline comments above are untouched by it.
    //
    // The poll never gives up (igor2 bug 2026-11-27: on iPhone Safari a
    // failed poll, likely a suspended tab, left the panel dead for good
    // while another tab worked). A failure backs off, CHAT_POLL_MS doubling
    // to CHAT_POLL_MAX_MS, and keeps trying; the tab coming back
    // (visibilitychange, pageshow from the back-forward cache) or the
    // network coming back ('online') polls at once, as does "Try again" on
    // the error line. Each poll is capped at CHAT_POLL_GUARD_MS whether or
    // not its fetch ever settles, and only the newest round reschedules,
    // so a hung request can't stall or double the loop. The next success
    // clears the error line and re-reads the health dot.
    var CHAT_POLL_MS = 4000;
    var CHAT_POLL_MAX_MS = 60000;
    var CHAT_POLL_GUARD_MS = COCKPIT_TIMEOUT_MS + 4000;
    // The error line names the failure kind, the last success and attempt,
    // the retry count and wait, the Cockpit host and whether the tab was
    // hidden, with "Details" opening the Check card. The last CHAT_POLL_LOG
    // polls are kept in memory and go into the Check report.
    var CHAT_POLL_LOG = 20;
    var chatPolls = []; // {at, ok, kind, status, error, ms, hidden}, oldest first
    var chatLastOkAt = 0;
    var chatLastFail = null;
    var chatFails = 0; // failed polls in a row
    var chatRound = 0; // bumped by every tick; a stale round never reschedules
    var chatTimer = null;
    var chatLastId = null; // the newest message id the panel has from a poll
    var chatSeen = {}; // message id -> its bubble
    var chatRows = {}; // message id -> the message, `local` until a poll has it
    var chatCards = null; // the Cockpit's cards; null draws the messages
    var chatDrawn = {}; // card id -> {el, sig}
    var chatWhole = {}; // card id -> true once More was pressed
    var chatAbout = null; // {id, title}: the card the box is about
    var chatDayLast = ""; // the last "N days ago" line drawn, so one per day
    var chatBusy = ""; // the id of the message on its way

    // The receipt on each of Igor's messages, the Cockpit's own ladder
    // (cockpit-0gp, story 195): 👀 the Cockpit has it, 🫡 Larry has seen it,
    // 🏆 done; nothing while only sent. GET /page-chat carries `receipts`
    // on every poll (the `after` read never returns a drawn message again);
    // a Cockpit without them sends none, and no mark is drawn.
    var CHAT_RECEIPT = {
      received: ["👀", "Received"],
      seen: ["🫡", "Seen by Larry"],
      done: ["🏆", "Done"],
    };
    var CHAT_RECEIPT_RANK = { received: 1, seen: 2, done: 3 };

    var chatPanel = document.createElement("div");
    chatPanel.id = "blog-annot-chat";
    chatPanel.setAttribute("role", "dialog");
    chatPanel.setAttribute("aria-label", "Chat with Larry about this page");
    chatPanel.hidden = true;
    chatPanel.innerHTML =
      '<div class="bac-head"><b></b>' +
      '<button type="button" id="blog-annot-chat-close" aria-label="Close chat">×</button></div>' +
      '<div id="blog-annot-chat-log" aria-live="polite"></div>' +
      '<div id="blog-annot-chat-status"></div>' +
      '<button type="button" id="blog-annot-chat-connect" hidden>Connect to Larry</button>' +
      '<div class="baq-about" hidden><span></span><button type="button" class="baq-link">New question</button></div>' +
      '<div class="bac-row"><textarea id="blog-annot-chat-text" rows="2"></textarea>' +
      '<button type="button" id="blog-annot-chat-copy" hidden>Copy</button>' +
      '<button type="button" id="blog-annot-chat-send">Send</button></div>';
    if (!THREAD) put(chatPanel);
    var chatLog = chatPanel.querySelector("#blog-annot-chat-log");
    var chatTa = chatPanel.querySelector("#blog-annot-chat-text");
    var chatSendBtn = chatPanel.querySelector("#blog-annot-chat-send");

    // `retry` adds "Try again" (polls now) and "Details" (the Check card).
    function chatStatus(text, retry) {
      var el = chatPanel.querySelector("#blog-annot-chat-status");
      el.textContent = text || "";
      if (!text || !retry) return;
      function link(id, label, onClick) {
        var a = document.createElement("a");
        a.href = "#";
        a.id = id;
        a.textContent = label;
        a.style.marginLeft = "6px";
        a.onclick = function (e) {
          e.preventDefault();
          onClick();
        };
        el.appendChild(a);
      }
      link("blog-annot-chat-retry", "Try again", function () {
        chatStatus("Trying again…");
        chatTick();
      });
      if (!TRANSPORT) link("blog-annot-chat-details", "Details", checkOpen);
    }

    function chatFetch(path, init) {
      init = init || {};
      if (window.AbortSignal && AbortSignal.timeout)
        init.signal = AbortSignal.timeout(COCKPIT_TIMEOUT_MS);
      // Each error carries kind (http|timeout|network), status and the
      // browser's own text, for the chat's error line and poll log.
      function fail(msg, kind, status, detail) {
        var e = new Error(msg);
        e.kind = kind;
        e.status = status || 0;
        e.detail = detail || "";
        return e;
      }
      return fetch(LARRY + path, init).then(
        function (res) {
          if (res.status === 404)
            throw fail("this Cockpit has no page chat yet", "http", 404);
          if (!res.ok)
            throw fail("Cockpit returned " + res.status, "http", res.status);
          return res.json();
        },
        function (err) {
          // An older Cockpit answers 404 with no CORS header, which the browser
          // reports as a failed fetch, the same as being off the tailnet.
          var name = (err && err.name) || "";
          throw fail(
            "can't reach the Cockpit, or it has no page chat yet",
            name === "TimeoutError" || name === "AbortError"
              ? "timeout"
              : "network",
            0,
            String((err && err.message) || err || "")
          );
        }
      );
    }

    // The page's thread, or what came after the message `after`.
    function readChat(after) {
      if (!TRANSPORT)
        return chatFetch(
          "/page-chat?page=" +
            encodeURIComponent(CHAT_PAGE.permalink || CHAT_PAGE.page_url) +
            aliasQuery(ALIASES) +
            (after ? "&after=" + encodeURIComponent(after) : ""),
          { cache: "no-store" }
        );
      var page = CHAT_PAGE.page_url;
      // Asking names the page, and that waits for a Send too.
      if (!sentFrom(page)) return Promise.resolve({ ok: true, messages: [] });
      return carried("read", after ? { page: page, after: after } : { page: page });
    }
    function postChat(body) {
      if (!TRANSPORT)
        return chatFetch("/page-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      function sentIt() {
        keep(SENT_FROM_KEY + body.page_url, { at: Date.now() });
      }
      var what = {
        page_url: body.page_url,
        title: body.title || "",
        text: body.text,
        id: body.id,
      };
      if (body.reply_to) what.reply_to = body.reply_to;
      return carried("send", what).then(
        function (out) {
          sentIt();
          return out;
        },
        function (e) {
          if (!e.refused) sentIt(); // it may have gone
          throw e;
        }
      );
    }
    function sentFrom(page) {
      return !!kept(SENT_FROM_KEY + page);
    }
    // One call of the transport, failing as chatFetch does. How it went is what
    // the dot says of a loader's link to Larry.
    function carried(name, what) {
      return new Promise(function (done, fail) {
        function no(message, refused) {
          var e = new Error(message);
          e.kind = "transport";
          e.refused = !!refused;
          e.detail = message;
          setDot("failed", { why: message });
          fail(e);
        }
        var timer = setTimeout(function () {
          no(
            "no answer in " +
              TRANSPORT_TIMEOUT_MS / 1000 +
              " s" +
              (name === "send"
                ? ", so it may have gone. Sending it again is safe"
                : "")
          );
        }, TRANSPORT_TIMEOUT_MS);
        Promise.resolve()
          .then(function () {
            return TRANSPORT[name](what);
          })
          .then(
            function (out) {
              clearTimeout(timer);
              if (out && out.ok !== false) {
                setDot("answered");
                return done(out);
              }
              no(
                (out && out.error) || "there was no answer",
                out && !out.unknown
              );
            },
            function (err) {
              clearTimeout(timer);
              no(String((err && err.message) || err || "it failed"));
            }
          );
      });
    }

    // A message's text as nodes: message text never goes through innerHTML.
    // Igor's own words stay as typed, with http(s) URLs as links. Larry writes
    // Markdown: paragraphs, headings, lists, quotes, code, bold, italics and
    // links. Anything else (tables, HTML) shows as typed.
    var URL_RE = /https?:\/\/[^\s<>"']+/;
    var INLINE_RE = new RegExp(
      "`([^`\\n]+)`" + // 1: code
        "|(!?)\\[([^\\]\\n]*)\\]\\(<?(https?:\\/\\/(?:[^\\s<>\"'()]|\\([^\\s<>\"'()]*\\))+)>?\\)" + // 2-4: picture or link
        "|\\*\\*(?=\\S)([^\\n]*?\\S)\\*\\*" + // 5: bold
        "|\\*(?=[^\\s*])([^*\\n]*[^\\s*])\\*(?![\\w*])" + // 6: italics
        "|" +
        URL_RE.source,
      "g"
    );
    function chatNode(tag, into) {
      return into.appendChild(document.createElement(tag));
    }
    function chatText(into, text) {
      if (text) into.appendChild(document.createTextNode(text));
    }
    // A link when it is a real http(s) address, else false.
    function chatLink(into, url) {
      try {
        if (!/^https?:$/.test(new URL(url).protocol)) return false;
      } catch (e) {
        return false;
      }
      var a = chatNode("a", into);
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      return a;
    }
    function chatInline(into, text, plain) {
      var re = new RegExp(plain ? URL_RE.source : INLINE_RE.source, "g");
      var at = 0;
      for (var m; (m = re.exec(text)); ) {
        var end = m.index + m[0].length;
        chatText(into, text.slice(at, m.index));
        at = m.index;
        if (!plain && m[1]) {
          chatText(chatNode("code", into), m[1]);
        } else if (!plain && m[4]) {
          var named = chatLink(into, m[4]);
          if (!named) continue;
          // A picture is a link too: the panel is small.
          if (m[2]) chatText(named, "Picture: " + (m[3] || "open"));
          else if (m[3]) chatInlineNoLinks(named, m[3]);
          else chatText(named, m[4]);
        } else if (!plain && m[5]) {
          chatInline(chatNode("strong", into), m[5]);
        } else if (!plain && m[6]) {
          chatInline(chatNode("em", into), m[6]);
        } else {
          var url = m[0].replace(/[.,;:!?)\]*]+$/, "");
          var a = chatLink(into, url);
          if (!a) continue;
          chatText(a, url);
          end = m.index + url.length;
        }
        at = re.lastIndex = end;
      }
      chatText(into, text.slice(at));
    }
    // A link's own words: bold, italics and code, but no link inside a link.
    function chatInlineNoLinks(a, text) {
      var box = document.createElement("span");
      chatInline(box, text);
      [].slice.call(box.querySelectorAll("a")).forEach(function (x) {
        x.replaceWith(document.createTextNode(x.textContent));
      });
      while (box.firstChild) a.appendChild(box.firstChild);
    }
    function chatSetText(el, text, markdown) {
      el.textContent = "";
      if (!markdown) return chatInline(el, text, true);
      var list = null; // the open <ul>/<ol>
      var para = null; // the open paragraph, quote or list item
      var code = null; // the open code block
      text.split("\n").forEach(function (line) {
        if (/^\s*```/.test(line)) {
          code = code ? null : chatNode("pre", el);
          list = para = null;
          return;
        }
        if (code) return chatText(code, (code.firstChild ? "\n" : "") + line);
        if (!line.trim()) return void (para = null); // a list goes on past a blank line
        var item = /^\s*(?:[-*+]|(\d{1,3})[.)])\s+(.*)$/.exec(line);
        var head = /^#{1,6}\s+(.*?)\s*#*$/.exec(line);
        var quote = /^\s*>\s?(.*)$/.exec(line);
        if (item) {
          var tag = item[1] ? "OL" : "UL";
          if (!list || list.tagName !== tag) {
            list = chatNode(tag, el);
            if (+item[1] > 1) list.start = +item[1];
          }
          para = chatNode("li", list);
          chatInline(para, item[2]);
        } else if (head) {
          list = para = null;
          chatInline(chatNode("strong", chatNode("p", el)), head[1]);
        } else {
          var kind = quote ? "BLOCKQUOTE" : "P";
          var goesOn = para && (para.tagName === kind || para.tagName === "LI");
          if (goesOn) chatText(para, "\n");
          else {
            list = null;
            para = chatNode(kind, el);
          }
          chatInline(para, quote ? quote[1] : line.trim());
        }
      });
    }

    // "1 day ago" / "3 days ago" for a ts on an earlier local calendar day,
    // "" for today, the future or no ts.
    function chatDaysAgo(ts) {
      var t = Date.parse(ts);
      if (!(t > 0)) return "";
      function midnight(d) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
      }
      var days = Math.round(
        (midnight(new Date()) - midnight(new Date(t))) / 86400000
      );
      if (!(days >= 1)) return "";
      return days === 1 ? "1 day ago" : days + " days ago";
    }

    // One bubble per message id, built as nodes (never HTML). The first message of
    // each earlier day gets a line above it saying how long ago that was.
    function chatAdd(m, state) {
      var el = m.id ? chatSeen[m.id] : null;
      if (!el) {
        var day = chatDaysAgo(m.ts);
        if (day && day !== chatDayLast) {
          var line = document.createElement("div");
          line.className = "bac-day";
          line.setAttribute("role", "separator");
          line.textContent = day;
          chatLog.appendChild(line);
        }
        if (day) chatDayLast = day;
        el = document.createElement("div");
        el.className = "bac-msg";
        chatLog.appendChild(el);
        if (m.id) chatSeen[m.id] = el;
      }
      chatFill(el, m, state);
      chatLog.scrollTop = chatLog.scrollHeight;
      return el;
    }
    function chatFill(el, m, state) {
      el.setAttribute("data-who", m.who === "larry" ? "larry" : "igor");
      chatSetText(el, String(m.text || ""), m.who === "larry");
      if (state) el.setAttribute("data-state", state);
      else el.removeAttribute("data-state");
      chatMark(el, m.receipt);
    }

    // An attribute, drawn by CSS: chatSetText empties the bubble's children.
    // Only forward, as in the Cockpit; never on Larry's or a sending bubble.
    function chatMark(el, receipt) {
      var mark = CHAT_RECEIPT[receipt];
      if (!mark || el.getAttribute("data-who") !== "igor") return;
      if (el.getAttribute("data-state")) return;
      var had = CHAT_RECEIPT_RANK[el.getAttribute("data-receipt")] || 0;
      if (CHAT_RECEIPT_RANK[receipt] <= had) return;
      el.setAttribute("data-receipt", receipt);
      el.setAttribute("data-mark", mark[0]);
      el.title = mark[1];
    }

    // ---- the chat as cards, see CARDS
    var CARD_LINES = 6; // of what came after the answer: three questions and answers

    // Cards or messages from here on; `cards` as the Cockpit sent it.
    function chatView(cards) {
      var turned = !cards !== !chatCards;
      chatCards = cards;
      if (turned) {
        chatLog.textContent = "";
        chatSeen = {};
        chatDrawn = {};
        chatDayLast = "";
        chatPanel.toggleAttribute("data-cards", !!cards);
        if (!cards)
          Object.keys(chatRows).forEach(function (id) {
            chatAdd(chatRows[id]);
          });
      }
      chatLabel();
    }

    // What the head and the box say they are for.
    function chatLabel() {
      var line = chatPanel.querySelector(".baq-about");
      line.hidden = !chatAbout;
      line.firstChild.textContent = chatAbout ? "About: " + chatAbout.title : "";
      chatPanel.querySelector(".bac-head b").textContent = chatCards
        ? "Questions on this page"
        : "Larry · this page";
      chatTa.placeholder = chatAbout
        ? "Ask about this answer"
        : chatCards
          ? "Ask a new question"
          : "Talk to Larry about this page…";
    }
    function chatSetAbout(about) {
      chatAbout = about;
      chatRemember(true);
      chatLabel();
      if (chatCards) chatDrawCards(about && about.id);
      chatTa.focus({ preventScroll: true }); // in the tap, or an iPhone opens no keyboard
    }

    function chatDiv(into, cls, text) {
      var el = chatNode("div", into);
      el.className = cls;
      chatText(el, text);
      return el;
    }
    function chatButton(into, cls, text, run) {
      var b = chatNode("button", into);
      b.type = "button";
      b.className = cls;
      b.textContent = text;
      b.onclick = run;
      return b;
    }

    // The Cockpit's cards with what it has not filed yet: on its card, or a
    // new one. `mine` is [{m, state}], a state being sending, unsent or "".
    function chatCardsNow() {
      var filed = {};
      var cards = chatCards.map(function (c) {
        c.rows.forEach(function (id) {
          filed[id] = true;
        });
        return Object.assign({ mine: [] }, c);
      });
      function file(m, about, state) {
        var card = cards.filter(function (c) {
          return about && c.rows.indexOf(about) >= 0;
        })[0];
        if (!card) {
          var title = m.text.replace(/\s+/g, " ").trim();
          if (title.length > 140) title = title.slice(0, 139) + "…";
          card = { id: m.id, title: title, rows: [], mine: [], isNew: true };
          cards.push(card);
        }
        card.mine.push({ m: m, state: state });
        card.state = "sent";
        card.says = { sending: "Sending…", unsent: "" }[state];
        if (card.says === undefined) card.says = "Sent";
      }
      Object.keys(chatRows).forEach(function (id) {
        var m = chatRows[id];
        if (m.local && !filed[id]) file(m, m.reply_to, "");
      });
      chatUnsent().forEach(function (u) {
        var b = u.body;
        file(
          { id: b.id, who: "igor", text: b.text, unsent: u },
          b.reply_to,
          b.id === chatBusy ? "sending" : "unsent"
        );
      });
      return cards.filter(function (c) {
        // older than what a read brings: its words are not here
        return (
          c.mine.length ||
          c.rows.some(function (id) {
            return chatRows[id];
          })
        );
      });
    }

    // Only a card that changed is made again: the rest keep their place, their
    // focus and their selected text, and are not read out twice. `show` is the
    // card to bring into sight.
    function chatDrawCards(show) {
      var fresh = !chatLog.firstChild;
      var low =
        chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 8;
      var was = chatDrawn;
      chatDrawn = {};
      chatCardsNow().forEach(function (c, i) {
        var on =
          !!chatAbout &&
          (c.id === chatAbout.id || c.rows.indexOf(chatAbout.id) >= 0);
        var sig = JSON.stringify([
          c,
          on,
          !!chatWhole[c.id],
          c.rows.map(function (id) {
            return chatRows[id] ? chatRows[id].receipt || 1 : 0;
          }),
        ]);
        var had = was[c.id];
        delete was[c.id];
        var el = had && had.sig === sig ? had.el : chatCard(c, on);
        if (had && had.el !== el) {
          var focus = had.el.querySelector(":focus");
          had.el.replaceWith(el);
          focus = focus && el.querySelector("." + focus.className.split(" ")[1]);
          if (focus) focus.focus({ preventScroll: true });
        }
        if (chatLog.children[i] !== el)
          chatLog.insertBefore(el, chatLog.children[i] || null);
        chatDrawn[c.id] = { el: el, sig: sig };
        // More is there when something is cut off, which only the page knows
        var more = el.querySelector(".baq-more");
        [].forEach.call(el.querySelectorAll(".baq-clip"), function (x) {
          if (x.scrollHeight > x.clientHeight + 1) more.hidden = false;
        });
      });
      Object.keys(was).forEach(function (id) {
        was[id].el.remove();
      });
      var card = show && chatDrawn[show];
      if (card) {
        var a = card.el.getBoundingClientRect();
        var b = chatLog.getBoundingClientRect();
        if (a.top < b.top || a.height > b.height)
          chatLog.scrollTop += a.top - b.top - 12;
        else if (a.bottom > b.bottom)
          chatLog.scrollTop += a.bottom - b.bottom + 12;
      } else if (fresh || low) chatLog.scrollTop = chatLog.scrollHeight;
    }

    function chatCard(c, on) {
      var el = document.createElement("div");
      var whole = !!chatWhole[c.id];
      var answer = chatRows[c.answer];
      var more = (c.more || []).filter(function (x) {
        return chatRows[x.id];
      });
      var left = Math.max(0, more.length - CARD_LINES);
      var first = answer ? answer.text.trim().split(/\n[ \t]*\n/)[0] : "";
      el.className = "baq";
      el.setAttribute("role", "article");
      el.toggleAttribute("data-on", on);
      var title = chatDiv(el, "baq-title", c.title);
      title.setAttribute("role", "heading");
      title.setAttribute("aria-level", "3");
      if (whole) {
        var all = chatDiv(el, "baq-all");
        c.rows.forEach(function (id) {
          var m = chatRows[id];
          if (!m) return;
          m = Object.assign({}, m, { who: m.who === "igor" ? "igor" : "larry" });
          chatFill(chatDiv(all, "bac-msg"), m);
        });
      } else if (answer) {
        chatSetText(chatDiv(el, "baq-answer baq-clip"), first, true);
      } else if (!c.answer && c.state !== "sent") {
        chatDiv(el, "baq-doing", c.doing || "Larry has it");
      }
      var toggle = chatButton(
        el,
        "baq-link baq-more",
        whole ? "Less" : left ? "More, with " + left + " earlier" : "More",
        function () {
          if (whole) delete chatWhole[c.id];
          else chatWhole[c.id] = true;
          chatDrawCards(c.id);
        }
      );
      toggle.setAttribute("aria-expanded", String(whole));
      toggle.hidden = !(
        whole ||
        left ||
        (answer && first !== answer.text.trim())
      );
      var mine = c.isNew ? [] : c.mine;
      if ((!whole && more.length) || mine.length) {
        var then = chatDiv(el, "baq-then");
        var line = function (who, words) {
          var p = chatDiv(then, "baq-clip");
          chatText(
            chatNode("b", p),
            { igor: "You: ", larry: "Larry: " }[who] || "Agent: "
          );
          chatText(p, words);
        };
        if (!whole)
          more.slice(left).forEach(function (x) {
            line(chatRows[x.id].who, x.words);
          });
        mine.forEach(function (x) {
          line("igor", x.m.text);
        });
      }
      if (!whole && answer && c.doing) chatDiv(el, "baq-doing", c.doing);
      c.mine.forEach(function (x) {
        if (x.state === "unsent") chatUnsentRow(el, x.m.unsent);
      });
      var foot = chatDiv(el, "baq-foot");
      var says = chatNode("span", foot);
      says.setAttribute("data-state", c.state);
      says.textContent = c.says;
      if (!c.isNew)
        chatButton(foot, "baq-link baq-ask", "Ask about this", function () {
          chatSetAbout({ id: c.id, title: c.title });
        });
      return el;
    }

    // fromId re-reads the whole thread and, when it holds that message,
    // redraws it in the Cockpit's order: after the first send makes a thread,
    // the Cockpit's opener goes above Igor's message, not below it.
    function chatPoll(fromId) {
      if (!LARRY || chatPanel.hidden || !live) return Promise.resolve();
      var t0 = Date.now();
      var hidden = !!document.hidden;
      var asked = CHAT_PAGE;
      return readChat(fromId ? null : chatLastId)
        .then(function (out) {
          if (asked !== CHAT_PAGE) return true;
          chatRecord({
            at: t0,
            ok: true,
            status: 200,
            ms: Date.now() - t0,
            hidden: hidden,
          });
          chatLastOkAt = t0;
          var msgs = out.messages || [];
          if (fromId) {
            var has = msgs.some(function (x) {
              return x.id === fromId;
            });
            if (!has) return true;
            chatLog.textContent = "";
            chatSeen = {};
            chatRows = {};
            chatDayLast = "";
            chatLastId = null;
          }
          chatView(Array.isArray(out.cards) ? out.cards : null);
          msgs.forEach(function (m) {
            if (m.id) keep(UNSENT_KEY + m.id, null); // it landed after all
            if (m.id) chatRows[m.id] = m;
            if (!chatCards) chatAdd(m);
            if (m.id) chatLastId = m.id;
          });
          var receipts = out.receipts || {};
          Object.keys(receipts).forEach(function (id) {
            if (chatRows[id]) chatRows[id].receipt = receipts[id];
            if (chatSeen[id]) chatMark(chatSeen[id], receipts[id]);
          });
          chatDrawUnsent();
          if (!chatBusy)
            chatStatus(
              TRANSPORT && !sentFrom(asked.page_url)
                ? "Nothing has gone to Larry from this page yet. His answers show here after your first Send."
                : ""
            );
          offerConnect(false);
          flushToCockpit();
          return true;
        })
        .catch(function (err) {
          if (asked !== CHAT_PAGE) return true;
          chatLastFail = {
            at: t0,
            ok: false,
            kind: err.kind || "network",
            status: err.status || 0,
            error: err.detail || "",
            ms: Date.now() - t0,
            hidden: hidden,
          };
          chatRecord(chatLastFail);
          chatShowFail(0);
          offerConnect(true);
          setDot("unreachable");
          return false;
        });
    }

    // The recent poll log the Check report carries (see CHAT PANEL).
    function chatRecord(p) {
      chatPolls.push(p);
      if (chatPolls.length > CHAT_POLL_LOG) chatPolls.shift();
    }

    // The error line for the latest failure; nextMs is the wait before the
    // next try, or 0 while it is not decided yet.
    function chatShowFail(nextMs) {
      var f = chatLastFail;
      if (!f) return;
      chatStatus(
        chatFailLine({
          kind: f.kind,
          status: f.status,
          error: f.error,
          lastOkAt: chatLastOkAt,
          lastTryAt: f.at,
          fails: chatFails,
          nextMs: nextMs,
          cockpit: LARRY,
          hidden: f.hidden,
        }),
        true
      );
    }

    // One round of the poll loop (see CHAT PANEL): poll unless the tab is
    // hidden, then arm the next round at the backoff delay. Resolves once
    // the round is decided, even if its fetch never settles.
    function chatTick() {
      var round = ++chatRound;
      clearTimeout(chatTimer);
      chatTimer = null;
      if (chatPanel.hidden || !live || !LARRY) return Promise.resolve();
      if (document.hidden) {
        chatArm(round);
        return Promise.resolve();
      }
      var guard;
      var tryAt = Date.now();
      var capped = new Promise(function (res) {
        guard = setTimeout(function () {
          res(false);
        }, CHAT_POLL_GUARD_MS);
      });
      return Promise.race([chatPoll(), capped]).then(function (ok) {
        clearTimeout(guard);
        if (round !== chatRound) return;
        var wasFailing = chatFails > 0;
        if (ok === false) {
          if (!chatLastFail || chatLastFail.at < tryAt) {
            // The guard fired: the fetch never settled.
            chatLastFail = {
              at: tryAt,
              ok: false,
              kind: "timeout",
              status: 0,
              error:
                "no answer in " +
                CHAT_POLL_GUARD_MS / 1000 +
                " s, request hung",
              ms: CHAT_POLL_GUARD_MS,
              hidden: !!document.hidden,
            };
            chatRecord(chatLastFail);
          }
          chatFails++;
          chatShowFail(
            chatPollDelay(chatFails, CHAT_POLL_MS, CHAT_POLL_MAX_MS)
          );
        } else {
          chatFails = 0;
          // Back after a failure: the dot shows the Cockpit's real state.
          if (wasFailing) refreshLarry();
        }
        chatArm(round);
      });
    }

    function chatArm(round) {
      if (round !== chatRound || chatPanel.hidden || !live) return;
      chatTimer = setTimeout(
        chatTick,
        chatPollDelay(chatFails, CHAT_POLL_MS, CHAT_POLL_MAX_MS)
      );
    }

    // Back in view, back from the back-forward cache, or back online: poll
    // now instead of waiting out the backoff.
    function chatResume() {
      if (chatPanel.hidden || !live || !LARRY) return;
      if (document.hidden) return;
      chatTick();
    }
    on(document, "visibilitychange", chatResume);
    on(window, "pageshow", function (e) {
      if (e.persisted) chatResume();
    });
    on(window, "online", chatResume);

    function chatOpen() {
      if (!LARRY && !SAME_HOST && OWNER) {
        var origin = cockpitOrigin(
          window.prompt(
            "Cockpit address for the chat (https://…), saved in this browser.",
            DEFAULT_COCKPIT
          )
        );
        if (origin) {
          useCockpit(origin);
        }
      }
      followPage();
      chatPanel.hidden = false;
      chatDrawUnsent();
      chatSendBtn.disabled = !LARRY;
      if (!LARRY) {
        offerConnect(true);
        chatStatus(
          OWNER
            ? "No Cockpit address, so the chat is off. Open it again to set one."
            : "Larry isn't connected in this browser. Write here, then Copy and send it to Igor."
        );
        chatTa.focus();
        return Promise.resolve();
      }
      chatTa.focus();
      chatFails = 0;
      return chatTick();
    }

    function chatClose() {
      chatRemember();
      chatPanel.hidden = true;
      chatDrawUnsent();
      chatRound++; // an in-flight round must not re-arm
      clearTimeout(chatTimer);
      chatTimer = null;
    }

    var chatPrev = "";
    var chatEnterAt = null;
    var chatDraft = ""; // what is kept of the box
    var chatWas = null; // {text, id} of the message Edit put back in the box

    function chatDraftKey(what) {
      return DRAFT_KEY + what + "|" + CHAT_PAGE.page_url;
    }
    function chatRemember(anyway) {
      var text = chatTa.value;
      if (THREAD || (text === chatDraft && !anyway)) return;
      chatDraft = text;
      var draft = text.trim()
        ? { text: text, was: chatWas, about: chatAbout || undefined }
        : null;
      if (!keep(chatDraftKey("chat"), draft)) chatStatus(NO_ROOM);
    }
    // The page's own draft into the box, after any words of a Talk whose
    // recording went with a reload.
    function chatRestore() {
      if (THREAD) return;
      var draft = kept(chatDraftKey("chat")) || { text: "" };
      chatTa.value = chatPrev = chatDraft = draft.text;
      chatWas = draft.was || null;
      chatAbout = draft.about || null;
      chatLabel();
      var said = !talk && !talkPending && kept(chatDraftKey("talk"));
      if (said) {
        chatPutBack(said.text);
        keep(chatDraftKey("talk"), null);
      }
      chatDrawUnsent();
    }
    function chatPutBack(text) {
      var there = chatTa.value.trim();
      chatTa.value = chatPrev = (there ? there + "\n\n" : "") + text;
      chatRemember();
    }

    // This page's messages the Cockpit has not said it has, oldest first.
    function chatUnsent() {
      return keptUnder(UNSENT_KEY)
        .filter(function (m) {
          return m.body && m.body.page_url === CHAT_PAGE.page_url;
        })
        .sort(function (a, b) {
          return a.at - b.at;
        });
    }
    function chatDrawUnsent() {
      if (THREAD) return;
      var list = chatUnsent();
      if (chatCards) chatDrawCards();
      else
        list.forEach(function (m) {
          var id = m.body.id;
          var state = id === chatBusy ? "sending" : "unsent";
          if (chatSeen[id] && chatSeen[id].getAttribute("data-state") === state)
            return;
          var el = chatAdd({ id: id, who: "igor", text: m.body.text }, state);
          if (state === "sending") return;
          chatUnsentRow(el, m);
          chatLog.scrollTop = chatLog.scrollHeight;
        });
      var state = !chatPanel.hidden
        ? ""
        : list.length
          ? " · not sent"
          : chatTa.value.trim()
            ? " · draft"
            : "";
      setWords(
        byId("blog-annot-chat-toggle"),
        folded && !chatPanel.hidden ? "Close chat" : "Chat" + state,
        !!state
      );
      chatLeft = folded ? list.length : 0;
      paintMore();
    }
    function chatUnsentRow(into, m) {
      var row = chatDiv(into, "bac-unsent", "Not sent");
      chatButton(row, "", "Retry", function () {
        chatPost(m);
      });
      chatButton(row, "", "Edit", function () {
        chatEdit(m);
      });
    }
    // Back in the box, to change or copy. Sent as it was, it keeps its id.
    function chatEdit(m) {
      if (chatBusy === m.body.id) return;
      chatWas = { text: m.body.text, id: m.body.id };
      chatAbout = m.about || null;
      chatPutBack(m.body.text);
      chatLabel();
      keep(m.key, null);
      if (chatCards) chatDrawCards();
      var el = chatSeen[m.body.id];
      delete chatSeen[m.body.id];
      if (el) el.remove();
      chatTa.focus();
    }

    function chatSend() {
      if (!LARRY || waitsForWords(chatTa, chatSend)) return Promise.resolve();
      var text = chatTa.value.trim();
      var waiting = chatUnsent()[0];
      if (chatBusy) {
        if (text)
          chatStatus("Still sending the last one. This one is kept in the box.");
        return Promise.resolve();
      }
      // Send on an empty box is for the message that did not go
      if (!text) return waiting ? chatPost(waiting) : Promise.resolve();
      var id =
        chatWas && chatWas.text === text
          ? chatWas.id
          : "pc-" +
            Date.now().toString(36) +
            Math.random().toString(36).slice(2, 10);
      // a site that changes in place often sets its title after its address
      if (TRANSPORT && ORIGIN + permalink() === CHAT_PAGE.page_url)
        CHAT_PAGE.title = title();
      // the page it was typed on, should the page have changed under it
      var body = { id: id, text: text, page_url: CHAT_PAGE.page_url };
      if (CHAT_PAGE.permalink) body.permalink = CHAT_PAGE.permalink;
      if (CHAT_PAGE.title) body.title = CHAT_PAGE.title;
      if (ALIASES.length) body.aliases = ALIASES;
      if (CHAT_PAGE.source_repo) body.source_repo = CHAT_PAGE.source_repo;
      if (CHAT_PAGE.source_repo && CHAT_PAGE.source_path)
        body.source_path = CHAT_PAGE.source_path;
      if (chatAbout) body.reply_to = chatAbout.id;
      var m = { key: UNSENT_KEY + id, at: Date.now(), body: body };
      if (chatAbout) m.about = chatAbout;
      keep(m.key, m); // before it leaves the box
      chatWas = chatAbout = null;
      chatTa.value = chatPrev = "";
      chatRemember();
      chatLabel();
      return chatPost(m);
    }

    // First try or retry: the id is the message's, so if an earlier try landed
    // after all (a timeout), the Cockpit sees a duplicate and wakes nobody twice.
    function chatPost(m) {
      if (chatBusy || !LARRY) return Promise.resolve();
      var id = m.body.id;
      var page = CHAT_PAGE;
      var fresh = chatLastId === null; // no message seen yet: a new thread
      chatBusy = id;
      chatSendBtn.disabled = true;
      chatDrawUnsent();
      if (chatCards) chatDrawCards(m.body.reply_to || id);
      return postChat(m.body)
        .then(
          function (out) {
            keep(m.key, null);
            chatBusy = "";
            if (page !== CHAT_PAGE) return;
            // chatLastId stays put: a reply that landed before this message
            // still comes in on the next poll, and this one is not shown twice.
            var sent = (out && out.messages && out.messages[0]) || {};
            var row = {
              id: id,
              who: "igor",
              text: m.body.text,
              receipt: sent.receipt,
              reply_to: m.body.reply_to,
              local: true,
            };
            // a poll may have had it first
            if (!chatRows[id]) chatRows[id] = row;
            if (!chatCards) chatAdd(row);
            chatStatus("");
            if (fresh) return chatPoll(id);
          },
          function (err) {
            chatBusy = "";
            if (page !== CHAT_PAGE || !kept(m.key)) return; // or a poll had it
            chatStatus(
              "Not sent (" +
                (err.message || err) +
                "). It is kept above: Retry, or Edit to change or copy it."
            );
            offerConnect(true);
          }
        )
        .then(function () {
          chatDrawUnsent();
          chatSendBtn.disabled = !LARRY;
        });
    }

    if (!THREAD)
      byId("blog-annot-chat-toggle").onclick = function () {
        if (chatPanel.hidden) chatOpen();
        else chatClose();
      };
    chatPanel.querySelector("#blog-annot-chat-close").onclick = chatClose;
    chatSendBtn.onclick = chatSend;
    chatPanel.querySelector(".baq-about button").onclick = function () {
      chatSetAbout(null);
    };
    chatPanel.querySelector("#blog-annot-chat-connect").onclick = connectOpen;
    // Copy works with or without Larry: the message with the page link,
    // to paste to Igor anywhere.
    chatPanel.querySelector("#blog-annot-chat-copy").onclick = function () {
      var text = chatTa.value.trim();
      if (!text) return;
      copyText("About " + CHAT_PAGE.page_url + "\n\n" + text).then(
        function () {
          chatStatus("Copied with the page link. Paste it to Igor.");
        },
        function () {
          chatStatus("Copy failed. Select the text by hand.");
        }
      );
    };
    chatTa.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") {
        chatClose();
        return;
      }
      if (
        (e.key === "Enter" || e.keyCode === 13) &&
        !e.shiftKey &&
        !e.isComposing
      ) {
        e.preventDefault();
        chatSend();
      }
    });
    // Keyboards and dictation that send no usable Enter key insert newlines
    // instead: two at the end send, as the note composer saves. Not with a
    // transport: dictation there often pastes, and pasted text must not send.
    chatTa.addEventListener("input", function () {
      var next = chatTa.value;
      var atEnd =
        chatTa.selectionStart === next.length &&
        chatTa.selectionEnd === next.length;
      var step = noteEnterStep(chatPrev, next, atEnd, chatEnterAt, Date.now());
      chatPrev = next;
      chatEnterAt = step.lastAt;
      chatRemember();
      if (step.save && !TRANSPORT) chatSend();
    });

    var stopCapture = stop;
    stop = function () {
      stopCapture();
      chatClose();
    };
    api.chat = {
      open: chatOpen,
      close: chatClose,
      send: chatSend,
      poll: chatPoll,
      tick: chatTick,
    };

    // ---------------------------------------------------------------- talk
    // See TALK WHILE POINTING above. Nothing here runs until Talk is
    // pressed: no mic, no listener. One recording at a time; one not yet
    // sent keeps its body (and id) until it goes or is discarded.
    var talkBtn = byId("blog-annot-talk");
    var talk = null; // the recording in progress
    // A finished recording not yet sent: {body, live, whole, failed}. `live`:
    // words were put in the box; `whole`: all of them.
    var talkPending = null;
    // Sent by "Send + next", not yet answered or failed; `words` is their text.
    var talkOut = [];
    var TALK_KEPT =
      "Listening. One before this wasn't sent. It is kept, and comes back after this one.";
    var talkSending = false;
    var talkSure = 0; // Discard was tapped once, until this time
    var talkTick = null;
    var TALK_OK = OWN_WAY
      ? !!TALK
      : !!(
          window.MediaRecorder &&
          navigator.mediaDevices &&
          navigator.mediaDevices.getUserMedia
        );

    var talkBox = document.createElement("div");
    talkBox.id = "blog-annot-talkbox";
    talkBox.setAttribute("role", "dialog");
    talkBox.setAttribute("aria-label", "Talk to Larry about this page");
    talkBox.hidden = true;
    // data-no-mic: a page with the Cockpit's text box puts no second mic here
    talkBox.innerHTML =
      '<div class="bat-bar">' +
      icon("mic") +
      '<span class="bat-level" aria-hidden="true"><i></i></span>' +
      '<span class="bat-clock">0:00</span>' +
      iconButton(
        'class="bat-stop ba-ico" title="Stop, and look at the words first"',
        "stop",
        "Stop"
      ) +
      "</div>" +
      '<div class="bat-said" role="status"></div>' +
      '<textarea id="blog-annot-talk-text" data-no-mic aria-label="Your words" ' +
      'placeholder="Your words show up here as you speak"></textarea>' +
      '<div class="bat-row">' +
      iconButton('class="bat-discard ba-ico" title="Discard"', "trash", "Discard") +
      iconButton('class="bat-send ba-ico" title="Stop and send"', "send", "Stop and send") +
      iconButton('class="bat-next ba-ico" title="Send + next"', "send", "Send + next") +
      "</div>";
    // send, then start over
    talkBox.querySelector(".bat-next .ba-svg").insertAdjacentHTML("afterend", icon("again"));
    nameOnHold(talkBox);
    if (talkBtn) put(talkBox);
    var talkTa = talkBox.querySelector("textarea");
    function talkPart(name) {
      return talkBox.querySelector(".bat-" + name);
    }
    function talkSay(text) {
      var el = talkPart("said");
      if (el.textContent !== text) el.textContent = text;
    }
    // Which parts of the box show, from what is under way.
    function talkPaint() {
      var rec = !!(talk && talk.rec);
      var it = rec ? talk : talkPending;
      talkBox.hidden = !it;
      if (!it) return;
      if (rec) talkBox.setAttribute("data-rec", "");
      else talkBox.removeAttribute("data-rec");
      talkPart("bar").hidden = !rec;
      var coming = rec && it.coming;
      talkTa.hidden = !it.live && !coming;
      talkPart("stop").hidden = !rec || (!it.live && !coming && !TALK);
      talkPart("stop").disabled = talkSending;
      var sure = Date.now() < talkSure;
      setWords(talkPart("discard"), sure ? "Really discard?" : "Discard", sure);
      talkPart("discard").disabled = talkSending;
      talkTa.readOnly = talkSending || coming; // what is typed now would not go with it
      setWords(talkPart("send"), rec ? "Stop and send" : "Send", !rec);
      talkPart("send").title = rec ? "Stop and send" : "Send";
      // every word deleted is for Discard, not a send of the words he deleted
      talkPart("send").disabled = talkPart("next").disabled =
        talkSending || (!rec && it.live && it.whole && it.heard && !talkTa.value.trim());
    }

    var talkTold = ""; // what it last put beside the folded bar's icon
    function talkRender(state, label, why) {
      if (!talkBtn) return;
      talkBtn.hidden = !TALK_OK || !LARRY;
      state =
        state ||
        (talk
          ? "rec"
          : talkPending
            ? talkPending.failed
              ? "retry"
              : "draft"
            : "idle");
      talkBtn.setAttribute("data-state", state);
      talkBtn.setAttribute("aria-pressed", state === "rec" ? "true" : "false");
      talkBtn.disabled = state === "sending";
      var words =
        label ||
        {
          idle: "Talk",
          rec: "■ Stop",
          draft: "Send talk",
          retry: "↻ Retry talk",
          sending: "Sending…",
        }[state];
      setWords(talkBtn, words, words !== "Talk");
      talkPaint();
      if (!folded) return;
      paintMore(); // Talk may have come or gone
      // Its button is in the closed menu, so what it says shows beside the icon.
      var tell = words === "Talk" || !talkBox.hidden ? "" : why || words;
      if (tell === talkTold) return;
      if (tell || report === talkTold) sendLabel(tell);
      talkTold = tell;
    }

    function talkMime() {
      var kinds = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
      for (var i = 0; i < kinds.length; i++) {
        if (
          !MediaRecorder.isTypeSupported ||
          MediaRecorder.isTypeSupported(kinds[i])
        )
          return kinds[i];
      }
      return "";
    }

    function talkPoint(e, kind) {
      if (!talk || !talk.trace) return;
      if (kind === "cancel") {
        // the browser took the gesture (a touch or Pencil scroll): the finger
        // is not pointing at what scrolls under it, so scroll stops resolving
        talk.x = talk.y = null;
        return;
      }
      // the event clock; made relative to the recorder's start in talkFinish
      var t = e.timeStamp || performance.now();
      if (e.clientX !== undefined) {
        talk.x = e.clientX;
        talk.y = e.clientY;
      }
      var el = e.target;
      if (kind === "scroll") {
        // the page moved under a still pointer (a mouse, a hovering pen): what
        // is under it now
        if (talk.x === null || !document.elementFromPoint) return;
        // nor is the box of his words, scrolling as they come
        if (el && el.closest && el.closest(TALK_CHROME)) return;
        el = document.elementFromPoint(talk.x, talk.y);
      }
      var p = e.pointerType || talk.p || "";
      talk.p = p;
      if (kind === "move" && p === "pen" && !e.buttons) kind = "hover";
      var s = talk.trace.add(
        kind,
        p,
        talk.x,
        talk.y,
        t,
        el,
        talkWordAt(talk.x, talk.y, el)
      );
      if (s) talkOutline(talk.trace.elementOf(s.i));
      // a lifted finger points at nothing new; its last target stays in force
      if (kind === "up" && p === "touch") talk.x = talk.y = null;
    }

    // The block under the pointer gets a faint red outline while recording,
    // so Igor sees what Larry will be told he was pointing at.
    var talkLit = null;
    function talkOutline(el) {
      if (el === talkLit) return;
      if (talkLit) talkLit.classList.remove("blog-annot-pointing");
      talkLit = el || null;
      if (talkLit) talkLit.classList.add("blog-annot-pointing");
    }

    var TALK_EVENTS = {
      pointermove: "move",
      pointerdown: "down",
      pointerup: "up",
      pointercancel: "cancel",
    };
    var talkHandlers = {};
    Object.keys(TALK_EVENTS).forEach(function (type) {
      talkHandlers[type] = function (e) {
        talkPoint(e, TALK_EVENTS[type]);
      };
    });
    talkHandlers.scroll = function (e) {
      talkPoint(e, "scroll");
    };
    function talkListen(on) {
      Object.keys(talkHandlers).forEach(function (type) {
        var target = type === "scroll" ? window : document;
        if (on)
          target.addEventListener(type, talkHandlers[type], {
            capture: true,
            passive: true,
          });
        else target.removeEventListener(type, talkHandlers[type], true);
      });
    }

    // The Cockpit's dictation client, or null where it can't be had: a page
    // that already runs it lends its own copy, and any other loads it once, on
    // the first Talk. A script here can read what this one can, so it comes
    // only from the page's own host or the Cockpit published in this file,
    // never from another address a link could have saved. Resolves when it can
    // hear through `ctx`, however long that takes: the recording does not wait.
    var talkScript = null;
    function talkWords(ctx) {
      function client() {
        return window.TextBox && window.TextBox.dictate ? window.TextBox : null;
      }
      if (!ctx) return Promise.resolve(null);
      var ours = SAME_HOST || LARRY === DEFAULT_COCKPIT;
      if (!window.TextBox && !ours) return Promise.resolve(null);
      if (!talkScript && !window.TextBox)
        talkScript = new Promise(function (done) {
          var el = document.createElement("script");
          el.crossOrigin = "anonymous";
          el.onload = function () {
            done(client());
          };
          el.onerror = function () {
            talkScript = null; // the next Talk tries again
            el.remove();
            done(null);
          };
          el.src = LARRY + "/assets/textbox.js";
          document.head.appendChild(el);
        });
      return Promise.resolve(window.TextBox ? client() : talkScript)
        .then(function (box) {
          return (
            box &&
            box.prepare(ctx).then(function () {
              return box;
            })
          );
        })
        .catch(function () {
          return null;
        });
    }

    // The bar: how loud the mic is, off the recording's own stream.
    function talkMeter(mine) {
      var an;
      var buf;
      if (!TALK)
        try {
          an = mine.ctx.createAnalyser();
          an.fftSize = 1024;
          mine.ctx.createMediaStreamSource(mine.stream).connect(an);
          buf = new Float32Array(an.fftSize);
        } catch (e) {
          return; // no Web Audio: no bar, the recording is the same
        }
      else if (!mine.rec.level) return;
      // 0 to 1, or null while there is nothing to measure with
      function loudness() {
        if (TALK) return mine.rec.level();
        an.getFloatTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        return Math.sqrt(sum / buf.length);
      }
      var bar = talkPart("level").firstChild;
      var since = Date.now();
      mine.meter = setInterval(function () {
        var v = loudness();
        if (v === null) return;
        bar.style.width = Math.round(Math.min(1, v * TALK_GAIN) * 100) + "%";
        if (v > 0.003) mine.sound = true;
        else if (
          !mine.sound &&
          !mine.quiet &&
          (TALK || mine.ctx.state === "running") &&
          Date.now() - since > TALK_QUIET_MS
        ) {
          mine.quiet = true;
          talkSay("No sound yet. Is the microphone muted?");
        }
        if (mine.sound && mine.quiet) {
          mine.quiet = false;
          talkSay(mine.said);
        }
      }, 80);
    }

    // The same microphone through a delay line, which remembers what was said
    // before the live words could listen. Null without the parts for one.
    function talkLine(mine) {
      try {
        var from = mine.ctx.createMediaStreamSource(mine.stream);
        var mic = mine.ctx.createGain();
        var line = mine.ctx.createDelay(TALK_BEHIND_MS / 1000);
        var to = mine.ctx.createMediaStreamDestination();
        from.connect(mic);
        mic.connect(line);
        line.connect(to);
        return {
          stream: to.stream,
          behind: function (ms) {
            line.delayTime.value = ms / 1000;
          },
          // Hears no more, and plays out what it has. Muted, never
          // disconnected: Chromium then drops all that is still on the line.
          end: function () {
            mic.gain.value = 0;
          },
          close: function () {
            from.disconnect();
            line.disconnect();
          },
        };
      } catch (e) {
        return null;
      }
    }

    // Live words into the box, off the same microphone, from when `words`
    // (talkWords) is ready. They end once, by Stop or by failing; the recording
    // is under neither's control. Words said before they join are played to
    // them late; when that can't be done the box is never called whole.
    function talkDictate(mine, words) {
      function say(text) {
        mine.said = text;
        if (!mine.quiet) talkSay(text);
      }
      function noWords() {
        mine.live = false;
        say(
          "Recording. The words can't show up live here; they are written from the recording when you send it."
        );
        talkPaint();
      }
      var over;
      mine.wordsDone = new Promise(function (done) {
        over = done;
      });
      mine.coming = true;
      var began = performance.now();
      var line = mine.ctx && talkLine(mine);
      mine.stopWords = function () {
        if (line) line.close(); // Stop came before the words did
        over();
      };
      // words that were ready before the microphone join in this same turn
      var atOnce = true;
      setTimeout(function () {
        atOnce = false;
      }, 0);
      setTimeout(function () {
        if (mine.coming && !mine.stopping)
          say("Recording. The live words are late; the recording has all you say.");
      }, TALK_BEHIND_MS);
      say(
        talkOut.some(function (o) {
          return o.failed;
        })
          ? TALK_KEPT
          : "Listening. Point at things as you talk."
      );
      words.then(function (box) {
        var behind = performance.now() - began + TALK_LEAD_MS;
        var late = !atOnce && !!line && behind <= TALK_BEHIND_MS;
        if (mine.stopping) return;
        mine.coming = false;
        if (line && !(box && late)) line.close();
        if (!box) {
          noWords();
          return over();
        }
        if (late) line.behind(behind);
        mine.missed = !atOnce && !late;
        mine.live = true;
        talkPaint(); // the box must be showing to be written in
        if (mine.missed)
          say("Listening. What you said until now is only in the recording.");
        var on = box.dictate(talkTa, {
          stream: late ? line.stream : mine.stream,
          ctx: mine.ctx,
          client: "Page talk",
          done: function (end) {
            // it can also stop by itself (the screen locked), and then what
            // is said after that is only in the recording
            mine.whole = !!end.whole && !!mine.stopping && !mine.missed;
            mine.heard = !!talkTa.value.trim();
            if (!mine.whole && !mine.heard) mine.live = false;
            if (!mine.stopping) {
              if (!mine.live) noWords();
              else
                say(
                  "The live words stopped. Still recording, and the recording has all of it."
                );
            }
            if (late) line.close();
            talkPaint();
            over();
          },
        });
        if (!on) {
          if (late) line.close();
          noWords();
          return over();
        }
        function stop() {
          if (box.dictating && box.dictating(talkTa)) box.stop();
        }
        mine.stopWords = function () {
          if (!late) return stop();
          line.end();
          setTimeout(stop, behind); // his last words are still on the line
        };
      });
    }

    // The words in the box, for as long as the recording has not gone.
    function talkKey(it) {
      return DRAFT_KEY + "talk|" + (it.page || it.body).page_url;
    }
    function talkRemember() {
      var it = talk && talk.rec ? talk : talkPending;
      if (!it) return;
      var text = talkTa.value.trim();
      keep(talkKey(it), text ? { text: text } : null);
    }

    function talkMicOff(stream) {
      if (TALK) return stream.close();
      stream.getTracks().forEach(function (tr) {
        tr.stop();
      });
    }

    // `last`: the recording "Send + next" just ended, whose open microphone
    // and audio this one takes over.
    function talkStart(last) {
      if (talk || talkPending || !LARRY || !TALK_OK) return Promise.resolve();
      followPage();
      talk = { starting: true };
      talkRender("sending", "Mic…");
      var ctx = last ? last.ctx : null;
      try {
        // in the tap itself, or an iPhone leaves it suspended
        if (!last && !TALK)
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx && ctx.state === "suspended") ctx.resume();
      } catch (e) {
        /* no Web Audio: no bar and no live words */
      }
      var words = talkWords(ctx);
      return Promise.resolve(
        TALK
          ? Promise.resolve().then(function () {
              return TALK.open();
            })
          : last
            ? last.stream
            : navigator.mediaDevices.getUserMedia({ audio: true })
      ).then(
        // `stream` of a loader: its recorder, which owns one
        function (stream) {
          if (!live || !talk || !talk.starting) {
            // Comments went off while the mic prompt was up
            talkMicOff(stream);
            if (ctx) ctx.close();
            talk = null;
            talkRender();
            return;
          }
          var mime = TALK ? "" : talkMime();
          var rec = TALK
            ? stream
            : mime
              ? new MediaRecorder(stream, { mimeType: mime })
              : new MediaRecorder(stream);
          talk = {
            rec: rec,
            stream: stream,
            ctx: ctx,
            mime: rec.mimeType || mime || "audio/webm",
            chunks: [],
            trace: pointTrace(),
            t0: performance.now(), // until the recorder says when it started
            x: null,
            y: null,
            p: "",
            coming: false, // words may still go into the box
            live: false, // words are going, or went, into the box
            whole: false, // and all of them did
            missed: false, // what was said before they came is not among them
            send: false, // Send was pressed: no look at the words first
            next: false, // "Send + next" was: this one goes, another starts
            page: CHAT_PAGE, // where it began, should the page change
          };
          var mine = talk;
          on(window, "beforeunload", askToStay);
          rec.ondataavailable = function (e) {
            if (e.data && e.data.size) mine.chunks.push(e.data);
          };
          rec.onstart = function (e) {
            // one clock: pointer events and this share event.timeStamp
            mine.t0 = (e && e.timeStamp) || performance.now();
            mine.started = Date.now();
          };
          rec.onstop = function () {
            talkFinish(mine);
          };
          // listening from now, not from onstart: a point made while the
          // recorder spins up counts as at its start (t 0)
          talkListen(true);
          rec.start(1000);
          mine.timer = setTimeout(talkStop, TALK_MAX_MS);
          talkTa.value = "";
          talkPart("clock").textContent = "0:00";
          talkDictate(mine, words);
          talkMeter(mine);
          talkRender("rec");
          talkTick = setInterval(function () {
            if (!mine.started) return;
            var s = Math.floor((Date.now() - mine.started) / 1000);
            var clock =
              Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
            talkPart("clock").textContent = clock;
            talkRender("rec", "■ Stop " + clock);
          }, 1000);
        },
        function (err) {
          if (ctx) ctx.close();
          talk = null;
          talkBtn.title = "Mic not available: " + ((err && err.message) || err);
          talkRender("idle", "No mic", talkBtn.title);
          setTimeout(function () {
            talkRender();
          }, 3000);
        }
      );
    }

    function talkNext() {
      if (talk) {
        talk.next = true;
        return talkStop();
      }
      if (!talkPending) return;
      talkHandOver();
      talkStart();
    }

    // `send`: true sends without a look at the words.
    function talkStop(send) {
      if (!talk) return;
      if (talk.starting) {
        talk.starting = false; // the mic answer will find it cancelled
        return;
      }
      if (send === true) talk.send = true;
      if (talk.rec.state !== "inactive") talk.rec.stop();
    }

    // Comments off mid-recording: the mic goes off and nothing is sent.
    function talkCancel() {
      if (!talk) return;
      talk.cancelled = true;
      talkStop();
    }

    function talkDiscard() {
      if (Date.now() >= talkSure) {
        talkSure = Date.now() + 4000;
        setTimeout(talkPaint, 4050);
        return talkPaint();
      }
      talkSure = 0;
      if (talk && talk.rec) keep(talkKey(talk), null);
      if (talkPending) keep(talkKey(talkPending), null);
      if (talk) {
        talk.dropped = true;
        talkStop();
      }
      talkPending = null;
      talkRender();
      talkComeBack();
    }

    function talkFinish(mine) {
      mine.stopping = true;
      talkListen(false);
      talkOutline(null);
      clearTimeout(mine.timer);
      clearInterval(talkTick);
      clearInterval(mine.meter);
      mine.stopWords();
      function micOff() {
        talkMicOff(mine.stream);
      }
      // a loader's recorder is one recording's; the next opens its own
      if (!mine.next || TALK) micOff();
      var length = Math.round(mine.started ? Date.now() - mine.started : 0);
      if (!mine.dropped && mine.chunks.length) {
        talkSending = true; // the box holds still for its last words
        talkSay("Getting your last words…");
        talkRender("sending");
      }
      return Promise.all([
        blobBase64(new Blob(mine.chunks, { type: mine.mime })),
        mine.wordsDone,
      ]).then(function (got) {
        // Comments off or Discard may have come after the tap
        var next = mine.next && !mine.cancelled && !mine.dropped && mine.chunks.length;
        if (!next) {
          if (mine.next && !TALK) micOff();
          if (mine.ctx) mine.ctx.close();
        }
        talkSending = false;
        talk = null;
        if (mine.dropped || !mine.chunks.length) {
          talkRender();
          return talkComeBack();
        }
        mine.trace.samples.forEach(function (s) {
          s.t = Math.max(0, Math.round(s.t - mine.t0));
        });
        var body = {
          id:
            "pt-" +
            Date.now().toString(36) +
            Math.random().toString(36).slice(2, 10),
          page_url: mine.page.page_url,
          mime: mine.mime,
          duration_ms: length,
          targets: mine.trace.targets,
          trace: mine.trace.samples,
          audio: got[0],
        };
        if (mine.page.permalink) body.permalink = mine.page.permalink;
        if (mine.page.title) body.title = mine.page.title;
        if (ALIASES.length) body.aliases = ALIASES;
        if (mine.page.source_repo) body.source_repo = mine.page.source_repo;
        if (mine.page.source_repo && mine.page.source_path)
          body.source_path = mine.page.source_path;
        talkPending = {
          body: body,
          live: mine.live,
          whole: mine.whole,
          heard: mine.heard,
        };
        if (next) {
          talkHandOver();
          return talkStart(mine);
        }
        // no words to look over: Stop sends, as Send does. Not where the box
        // had promised words, and not on a loader's page, where nothing goes
        // before a press of Send.
        var toldNone = !mine.live && !mine.coming && !mine.missed && !TALK;
        if (!mine.cancelled && (mine.send || toldNone)) return talkSend();
        talkSay(
          !mine.live
            ? "Recorded, not sent."
            : !mine.whole
              ? "Some of what you said isn't here. The recording has all of it, and goes with this."
              : mine.heard
                ? "Fix anything, then Send."
                : "No words heard. Send the recording anyway?"
        );
        talkRender();
      });
    }

    function blobBase64(blob) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () {
          resolve(String(r.result).replace(/^data:[^,]*,/, ""));
        };
        r.onerror = function () {
          reject(r.error);
        };
        r.readAsDataURL(blob);
      });
    }

    function talkPost(it, text) {
      var body = it.body;
      delete body.text;
      delete body.text_whole;
      if (text) {
        body.text = text;
        if (!it.whole) body.text_whole = false;
      }
      if (TALK) return talkHand(body);
      var init = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      };
      if (window.AbortSignal && AbortSignal.timeout)
        init.signal = AbortSignal.timeout(TALK_TIMEOUT_MS);
      return fetch(LARRY + "/point-review", init).then(function (res) {
        return res.json().then(
          function (j) {
            if (!res.ok) throw new Error((j && j.error) || res.status);
            return j;
          },
          function () {
            throw new Error("Cockpit returned " + res.status);
          }
        );
      });
    }
    // A recording to the loader, which posts it.
    function talkHand(body) {
      var timer;
      return Promise.race([
        Promise.resolve()
          .then(function () {
            return TALK.send(body);
          })
          .then(function (out) {
            if (!out || out.ok === false)
              throw new Error((out && out.error) || "there was no answer");
            // what tells that a send happened, so Chat looks for the answer
            keep(SENT_FROM_KEY + body.page_url, { at: Date.now() });
            return out;
          }),
        new Promise(function (_, fail) {
          timer = setTimeout(function () {
            fail(new Error("no answer in " + TALK_TIMEOUT_MS / 1000 + " s"));
          }, TALK_TIMEOUT_MS);
        }),
      ]).finally(function () {
        clearTimeout(timer);
      });
    }
    function talkWhy(err) {
      return "Not sent (" + ((err && err.message) || err) + ").";
    }

    // The recording in the box goes on its own, and the box is free.
    function talkHandOver() {
      var it = talkPending;
      it.words = it.live ? talkTa.value.trim() : "";
      it.failed = false;
      talkPending = null;
      talkOut.push(it);
      keep(talkKey(it), null); // its words are in `it` until it has gone
      talkPost(it, it.words).then(
        function () {
          talkOut.splice(talkOut.indexOf(it), 1);
          if (!chatPanel.hidden) chatPoll();
        },
        function (err) {
          it.failed = true; // a retry keeps the id: a duplicate wakes nobody
          it.why = talkWhy(err);
          talkComeBack();
          if (talk && talk.rec && !talk.stopping) {
            talk.said = TALK_KEPT;
            if (!talk.quiet) talkSay(TALK_KEPT);
          }
          offerConnect(true);
        }
      );
    }
    // One that failed on its own is back in the box, once the box is empty.
    function talkComeBack() {
      if (talk || talkPending) return;
      var it = talkOut.filter(function (o) {
        return o.failed;
      })[0];
      if (!it) return;
      talkOut.splice(talkOut.indexOf(it), 1);
      talkPending = it;
      talkTa.value = it.words;
      talkRemember();
      talkSay(it.why + " It is kept here: press Send to try again.");
      talkRender("retry");
    }

    function talkSend() {
      var it = talkPending;
      var text = it.live ? talkTa.value.trim() : "";
      talkSending = true;
      talkSay("Sending…");
      talkRender("sending");
      return talkPost(it, text)
        .then(function (j) {
          talkSending = false;
          talkPending = null;
          keep(talkKey(it), null);
          // a Cockpit older than the box took the recording and not the text
          var old = text && !j.text_used;
          talkBtn.title = old
            ? "Larry got the recording, not your edits"
            : TALK_TITLE;
          talkRender("idle", old ? "✓ Sent, without edits" : "✓ Sent");
          talkComeBack();
          setTimeout(
            function () {
              if (!talk && !talkPending) talkRender();
            },
            old ? 6000 : 2000
          );
          if (!chatPanel.hidden) chatPoll();
        })
        .catch(function (err) {
          talkSending = false;
          it.failed = true; // a retry keeps the id: a duplicate wakes nobody
          var why = talkWhy(err);
          talkBtn.title = why + " Click to retry.";
          talkSay(why + " It is kept here: press Send to try again.");
          talkRender("retry");
          offerConnect(true);
        });
    }

    if (talkBtn) {
      talkBtn.onclick = function () {
        if (talk) return talkStop();
        if (talkPending) return talkSend();
        return talkStart();
      };
      talkPart("stop").onclick = function () {
        talkStop();
      };
      talkPart("send").onclick = function () {
        if (talk) return talkStop(true);
        if (talkPending) return talkSend();
      };
      talkPart("next").onclick = talkNext;
      talkPart("discard").onclick = talkDiscard;
      talkTa.addEventListener("input", function () {
        if (!talk || !talk.dropped) talkRemember();
        if (!talk) talkPaint();
      });
      talkRender();
    }

    chatRestore();

    var stopChat = stop;
    stop = function () {
      stopChat();
      talkCancel();
    };
    api.talk = {
      start: function () {
        return talkStart();
      },
      stop: talkStop,
      render: talkRender,
      state: function () {
        return talk;
      },
    };

    // ------------------------------------------------------------ open PRs
    function readPrCache() {
      try {
        var c = JSON.parse(sessionStorage.getItem(PR_CACHE_KEY) || "null");
        if (c && Array.isArray(c.prs) && Date.now() - c.at < PR_CACHE_MS)
          return c.prs;
      } catch (e) {
        /* no cache */
      }
      return null;
    }

    function writePrCache(prs) {
      try {
        sessionStorage.setItem(
          PR_CACHE_KEY,
          JSON.stringify({ at: Date.now(), prs: prs })
        );
      } catch (e) {
        /* private mode: refetch next page load */
      }
    }

    function githubJson(url) {
      return fetch(url, {
        headers: { Accept: "application/vnd.github+json" },
      }).then(function (res) {
        if (!res.ok) throw new Error("GitHub returned " + res.status);
        return res.json();
      });
    }

    // [{number, title, url, files: [repo-relative paths]}] for every open PR.
    // ponytail: first 100 PRs and first 100 files per PR only; a bigger PR
    // (an image bot) can miss a page. Upgrade: follow the Link header.
    var prsInFlight = null;
    function loadOpenPrs() {
      var cached = readPrCache();
      if (cached) return Promise.resolve(cached);
      if (prsInFlight) return prsInFlight;
      prsInFlight = githubJson(REPO_API + "/pulls?state=open&per_page=100")
        .then(function (pulls) {
          return Promise.all(
            pulls.map(function (p) {
              return githubJson(
                REPO_API + "/pulls/" + p.number + "/files?per_page=100"
              ).then(function (files) {
                return {
                  number: p.number,
                  title: p.title || "",
                  url: p.html_url || "",
                  files: files.map(function (f) {
                    return f.filename;
                  }),
                };
              });
            })
          );
        })
        .then(function (prs) {
          writePrCache(prs);
          return prs;
        });
      prsInFlight.then(
        function () {
          prsInFlight = null;
        },
        function () {
          prsInFlight = null;
        }
      );
      return prsInFlight;
    }

    function showOpenPrs(prs) {
      var el = byId("blog-annot-prs");
      if (!el) return; // pill gone (page torn down) before GitHub answered
      var mine = prsTouchingPath(prs, SRC.path);
      if (!mine.length) {
        el.hidden = true;
        el.innerHTML = "";
        return;
      }
      var links = mine.map(function (pr) {
        var n = Number(pr.number);
        var href = /^https:\/\/github\.com\//.test(pr.url)
          ? pr.url
          : "https://github.com/idvorkin/idvorkin.github.io/pull/" + n;
        return (
          '<a href="' +
          escapeHtml(href) +
          '" target="_blank" rel="noopener" title="' +
          escapeHtml(pr.title) +
          '">#' +
          n +
          "</a>"
        );
      });
      el.innerHTML =
        icon("pr") +
        "<span>This page has " +
        mine.length +
        " open PR" +
        (mine.length === 1 ? "" : "s") +
        ": " +
        links.join(" ") +
        "</span>";
      el.hidden = false;
    }

    // Fails silent: a rate limit or offline page shows no badge, nothing else.
    function refreshOpenPrs() {
      if (!ON_BLOG || !OWNER) return Promise.resolve();
      return loadOpenPrs().then(showOpenPrs, function () {
        writePrCache([]); // don't retry on every page load while limited
      });
    }
    api.refreshOpenPrs = refreshOpenPrs;
    refreshOpenPrs();

    function payloadJson(list) {
      return JSON.stringify(
        {
          permalink: permalink(),
          // The batch-level origin is the server you exported from. Each
          // annotation carries its own, because the buffer can span page
          // loads — and therefore servers.
          origin: ORIGIN,
          title: title(),
          url: ORIGIN + window.location.pathname,
          created: new Date().toISOString(),
          // Version of the page you happen to be on when you export. Each
          // annotation carries its own `version` too — that is the one that
          // matters, since the buffer can span posts and page loads.
          source_repo: ON_BLOG ? undefined : SRC.repo,
          source_path: ON_BLOG ? undefined : SRC.path,
          version: pageVersion(),
          annotations: list.map(withId),
        },
        null,
        2
      );
    }

    function getToken() {
      var t;
      try {
        t = store().getItem(TOKEN_KEY);
      } catch (e) {
        t = null;
      }
      if (t) return t;
      t = window.prompt(
        "GitHub personal access token with ONLY the `gist` scope.\n" +
          "Stored in this browser's localStorage — never committed."
      );
      if (!t) return null;
      t = t.trim();
      try {
        store().setItem(TOKEN_KEY, t);
      } catch (e) {
        /* still usable for this one upload */
      }
      return t;
    }

    // Create one secret gist holding `content` as review.json; resolves to
    // the gist. A rejected token is cleared so the next try re-prompts.
    function postGist(token, permalink, content) {
      var body = {
        // SECRET gist. `public: false` is the whole point — these are private
        // notes on unpublished thinking.
        public: false,
        // Larry greps for exactly this prefix. Do not reformat.
        description: "blog-review: " + permalink,
        files: { "review.json": { content: content } },
      };

      return fetch("https://api.github.com/gists", {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }).then(function (res) {
        if (res.status === 401 || res.status === 403) {
          try {
            store().removeItem(TOKEN_KEY);
          } catch (e) {
            /* ignore */
          }
          throw new Error(
            "GitHub rejected the token (" +
              res.status +
              "). It has been cleared — retry to re-enter one with `gist` scope."
          );
        }
        if (!res.ok) throw new Error("GitHub returned " + res.status);
        return res.json();
      });
    }

    function uploadGist(list, note) {
      var token = getToken();
      if (!token) {
        note.textContent = "No token — cancelled.";
        return;
      }
      note.textContent = "Uploading…";

      postGist(token, permalink(), payloadJson(list))
        .then(function (gist) {
          list.forEach(addSent);
          dropNotes(list);
          refreshPill();
          note.innerHTML =
            "Uploaded ✅ <a href='" +
            escapeHtml(gist.html_url) +
            "' target='_blank' rel='noopener'>" +
            escapeHtml(gist.html_url) +
            "</a><br>They are off the list.";
        })
        .catch(function (err) {
          // Never clear the buffer on failure — the notes are the valuable part.
          note.textContent = "Upload failed: " + err.message;
        });
    }
  }
})();
