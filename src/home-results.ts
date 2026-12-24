// ABOUTME: The home page's result list: which click opens a post, and which of two overlapping loads may show.
// ABOUTME: index.md calls these; they hold no DOM state.

/**
 * Where a click on a result should go, or null when the browser already has it.
 *
 * The whole row opens the post, but a click on the title is a real link:
 * following it here too made Cmd/Ctrl-click open the post in a new tab AND
 * leave the home page.
 */
export function rowClickUrl(event: MouseEvent): string | null {
  const target = event.target as Element | null;
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if (!target?.closest || target.closest("a")) return null;
  const url = target.closest<HTMLElement>("[data-url]")?.dataset.url;
  return url && /^(\/|https?:)/.test(url) ? url : null;
}

/**
 * Lets only the newest of several overlapping loads draw.
 *
 * Call the returned function when a load starts; it gives back a check that is
 * true until another load starts. The first search downloads the index, so its
 * answer can arrive after that of a later query, or after the box was cleared.
 */
export function latestOnly(): () => () => boolean {
  let newest = 0;
  return () => {
    const mine = ++newest;
    return () => mine === newest;
  };
}

/** Cuts text for a list row. Cut before escaping, or the cut can split "&amp;". */
export function shorten(text: string, max = 150): string {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}
