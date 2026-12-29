// ABOUTME: Ends a test page's timers with the page, as a browser does when a page closes.
// ABOUTME: vitest.setup.ts runs it for every test file; happy-dom's page is gone before the worker is.

type Timers = Pick<typeof globalThis, "setTimeout" | "setInterval">;

/** Wraps `page`'s timers. Once the returned function is called, none of them runs again. */
export function endTimersWithPage(page: Timers): () => void {
  let closed = false;
  for (const name of ["setTimeout", "setInterval"] as const) {
    const start = page[name] as (run: () => void, ms?: number) => unknown;
    (page as any)[name] = (run: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) =>
      start(() => {
        if (!closed) run(...args);
      }, ms);
  }
  return () => {
    closed = true;
  };
}
