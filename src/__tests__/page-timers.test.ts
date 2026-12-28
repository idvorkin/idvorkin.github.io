// ABOUTME: Pins that a timer a test leaves running cannot fire once its page is gone.
// ABOUTME: Intent (2026-12-28): `npx vitest run` exits 0 on a busy computer, where the worker outlives the page.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { endTimersWithPage } from "./page-timers";

describe("endTimersWithPage", () => {
  let page: Pick<typeof globalThis, "setTimeout" | "setInterval">;
  let closePage: () => void;
  let ran: string[];

  beforeEach(() => {
    vi.useFakeTimers();
    page = { setTimeout: globalThis.setTimeout, setInterval: globalThis.setInterval };
    closePage = endTimersWithPage(page);
    ran = [];
    page.setTimeout((what: string) => ran.push(what), 350, "once");
    page.setInterval((what: string) => ran.push(what), 200, "again");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs them, with their arguments, while the page is open", () => {
    vi.advanceTimersByTime(400);
    expect(ran).toEqual(["again", "once", "again"]);
  });

  it("runs none of them once the page is closed", () => {
    vi.advanceTimersByTime(250);
    closePage();
    vi.advanceTimersByTime(60_000);
    expect(ran).toEqual(["again"]);
  });

  it("hands back the id that clears one", () => {
    const id = page.setTimeout(() => ran.push("cleared"), 100);
    clearTimeout(id);
    vi.advanceTimersByTime(150);
    expect(ran).toEqual([]);
  });
});
