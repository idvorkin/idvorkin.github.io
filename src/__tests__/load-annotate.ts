// ABOUTME: Runs the real comment tool (assets/js/annotate.js) in the test's window, as a page's script tag would.
// ABOUTME: `settings` is what a site other than the blog sets first (see SETTINGS in that file).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function loadAnnotate(settings?: Record<string, unknown>) {
  (window as any).blogAnnotateSettings = settings;
  new Function(readFileSync(resolve(__dirname, "../../assets/js/annotate.js"), "utf8"))();
}
