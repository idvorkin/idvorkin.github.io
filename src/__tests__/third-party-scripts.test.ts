// ABOUTME: Every script another site serves to idvork.in names an exact version and carries an integrity hash.
// ABOUTME: A page's scripts can read the tokens this origin keeps in localStorage, so none may change by itself.

import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../..");
const SOURCES = [
  "_includes",
  "_layouts",
  "_d",
  "_td",
  "_posts",
  "_ig66",
  "_test",
  "static",
  "swings",
  "floating-zooming",
];

// These serve one address whose content changes (or no CORS header), so a
// hash cannot work. Only embeds that need them; do not add a library here.
const CANNOT_PIN = [
  "www.googletagmanager.com",
  "asciinema.org",
  "platform.twitter.com",
  "www.tiktok.com",
  "public.tableau.com",
  "c6.patreon.com",
  "cdn.tailwindcss.com",
];

type Tag = { file: string; html: string; url: string };

function externalScripts(): Tag[] {
  const files = execFileSync("git", ["ls-files", "--", ...SOURCES, ":(glob)*.html", ":(glob)*.md"], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter((f) => /\.(html|md)$/.test(f));
  return files.flatMap((file) => {
    const text = readFileSync(resolve(ROOT, file), "utf8")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/^```[\s\S]*?^```/gm, "");
    return [...text.matchAll(/<script\b[^>]*?\ssrc=["']((?:https?:)?\/\/[^"']+)["'][^>]*>/g)]
      .map((m) => ({ file, html: m[0], url: m[1] }))
      .filter((t) => !t.url.startsWith("https://raw.githubusercontent.com/idvorkin/"));
  });
}

describe("third-party scripts", () => {
  const tags = externalScripts();
  const pinnable = tags.filter((t) => !CANNOT_PIN.includes(new URL(t.url, "https://idvork.in").hostname));

  it("finds the site's scripts", () => {
    expect(pinnable.some((t) => t.file === "_includes/scripts.html")).toBe(true);
  });

  it("carry an integrity hash and ask for CORS, which the hash needs", () => {
    const bad = pinnable.filter((t) => !/\sintegrity=["']sha(384|512)-/.test(t.html) || !/\scrossorigin/.test(t.html));
    expect(bad.map((t) => `${t.file}: ${t.url}`)).toEqual([]);
  });

  it("name an exact version", () => {
    // js.withorbit.com has no versions: its hash alone holds it still.
    const bad = pinnable.filter((t) => !/\d+\.\d+\.\d+/.test(t.url) && !t.url.startsWith("https://js.withorbit.com/"));
    expect(bad.map((t) => `${t.file}: ${t.url}`)).toEqual([]);
  });
});

describe("workflows", () => {
  const dir = resolve(ROOT, ".github/workflows");
  const read = (name: string) => readFileSync(resolve(dir, name), "utf8");

  it("name every action by commit, which a moved tag cannot change", () => {
    const loose = readdirSync(dir)
      .filter((f) => f.endsWith(".yml"))
      .flatMap((f) => [...read(f).matchAll(/uses:\s*(\S+)/g)].map((m) => `${f}: ${m[1]}`))
      .filter((u) => !/@[0-9a-f]{40}$/.test(u));
    expect(loose).toEqual([]);
  });

  it("give the job that runs Claude over other repos' commits no write rights and no plain Bash", () => {
    const [generate, openPr] = read("changelog.yml").split(/^ {2}open-pr:$/m);
    expect(generate).toMatch(/^permissions: \{\}$/m);
    expect(generate).not.toMatch(/^\s+[a-z-]+: write$/m);
    expect(generate).toContain("github_token: ${{ github.token }}");
    expect(openPr).not.toContain("claude-code-action");
    const skill = readFileSync(resolve(ROOT, ".claude/skills/changelog/SKILL.md"), "utf8");
    for (const line of [/--allowedTools "(.*)"/.exec(generate)?.[1], /^allowed-tools: (.*)$/m.exec(skill)?.[1]]) {
      expect(line).toBeTruthy();
      expect(line?.split(",").map((t) => t.trim())).not.toContain("Bash");
    }
  });
});
