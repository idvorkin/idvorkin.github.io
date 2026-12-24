/**
 * Shared utility functions
 *
 * This file contains utility functions that are shared across multiple modules.
 */

/**
 * Creates HTML for a backlink
 */
export function MakeBackLinkHTML(url_info: IURLInfo) {
  const title_href = `<a href=${url_info.url}>${url_info.title}</a>`;
  const class_link = "link-box description truncate-css";
  const output = `
<div>
    <div class="${class_link}"> ${title_href}:<span class="link-description"> ${url_info.description} <span></div>
</div>`;
  return output;
}

/**
 * Returns a random element from an array
 */
export function random_from_list<T>(list: T[]): T | undefined {
  if (list.length === 0) return undefined;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Shuffles an array in place
 * https://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
 */
export function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length;
  let randomIndex: number;

  // While there remain elements to shuffle.
  while (currentIndex !== 0) {
    // Pick a remaining element.
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    // And swap it with the current element.
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }

  return array;
}

/**
 * This div gets content from the random_html_factory
 * and clicking does a re-randomize
 */
// Modern defer function that works with ES modules and includes logging
export function defer(fn: () => void, functionName?: string) {
  const name = functionName || fn.name || "anonymous function";

  if (document.readyState === "loading") {
    console.log(`🕐 Deferring ${name} until DOM is ready`);
    document.addEventListener("DOMContentLoaded", () => {
      console.log(`🚀 Executing deferred ${name}`);
      fn();
    });
  } else {
    console.log(`⚡ DOM already ready, executing ${name} immediately`);
    fn();
  }
}

export async function append_randomizer_div(
  parent_id: string | JQuery<HTMLElement>,
  random_html_factory: () => string | Promise<string>,
) {
  // as string to queit type checker.
  // Will be a noop if parent_id is already a jquery object
  const $parent = $(parent_id as string);
  if ($parent.length !== 1) {
    console.log(`append_randomizer_div ${parent_id} not present`);
    return;
  }
  const html = await random_html_factory();
  const new_element = $(html);
  $parent.empty().append(new_element);

  // Clicking on the element should result in a reload, unless you're
  // Clicking on a link
  $parent.click(async (event) => {
    if (event.target.tagName !== "A") {
      const html = await random_html_factory();
      const new_element = $(html);
      $parent.empty().append(new_element);
    }
  });
}

export interface IURLInfoMap {
  [key: string]: IURLInfo;
}

export interface IURLInfo {
  url: string;
  title: string;
  description: string;
  file_path: string;
  outgoing_links: string[];
  incoming_links: string[];
  redirect_url: string;
  doc_size: number;
  last_modified: string;
  /** Which /random?topic= rolls can land here; build_back_links.py derives it from the page's tags. */
  topics?: string[];
}

/** back-links.json: every page's title, description and links, plus the old addresses that redirect. */
export interface IBacklinks {
  redirects: { [key: string]: string };
  url_info: IURLInfoMap;
}

/**
 * Creates a modal.run redirect URL that will redirect to the proper blog page
 * @param path - The page path (e.g., "timeoff")
 * @param anchor - Optional anchor/section (e.g., "very-vegetating")
 * @returns The formatted modal.run redirect URL with query parameters
 */
export function makeRedirectUrl(path: string, anchor?: string): string {
  const baseUrl = "https://tinyurl.com/igor-blog/";

  // Combine path and anchor with # if anchor exists
  let fullPath = path;
  if (anchor) {
    fullPath = `${path}#${anchor}`;
  }

  // URL encode the path parameter
  const encodedPath = encodeURIComponent(fullPath);

  // Build the URL with query parameters
  const url = `${baseUrl}?path=${encodedPath}`;

  return url;
}

let loading_back_links: Promise<IBacklinks> | null = null;

/**
 * back-links.json, fetched and parsed once per page however many callers ask,
 * including callers that ask while it is still on its way (it is half a
 * megabyte). Same-origin: every deploy builds the file and ships it with the
 * site. A failed fetch gives an empty index, and the next caller tries again.
 */
export function get_back_links(): Promise<IBacklinks> {
  if (!loading_back_links) {
    loading_back_links = (async () => {
      const response = await fetch("/back-links.json");
      const data = await response.json();
      return { redirects: data.redirects ?? {}, url_info: data.url_info ?? {} };
    })().catch((error) => {
      console.error("Error fetching back-links.json", error);
      loading_back_links = null;
      return { redirects: {}, url_info: {} };
    });
  }
  return loading_back_links;
}

/** Every page's title, description and links, by its address. */
export async function get_link_info(): Promise<IURLInfoMap> {
  return (await get_back_links()).url_info;
}

/**
 * Picks a random content page, from one topic's posts when a topic is given.
 * A topic with no posts (unknown, empty, or an index built without topics) rolls
 * from everything instead, so a bad link still lands somewhere.
 */
export async function get_random_page_url(topic?: string | null): Promise<string> {
  try {
    const linkInfo = await get_link_info();
    const urls = Object.keys(linkInfo).filter((url) => {
      // Filter out non-content pages using exact path matching
      const excludedPaths = ["/404", "/404.html", "/search", "/recent", "/index.html", "/graph", "/about", "/random"];

      // Check if URL ends with any excluded path
      const isExcluded = excludedPaths.some((path) => url === path || url.endsWith(path));

      // Also exclude specific patterns
      const excludedPatterns = [
        "/ig66/", // Exclude all ig66 subdirectory pages
      ];

      const hasExcludedPattern = excludedPatterns.some((pattern) => url.includes(pattern));

      return !isExcluded && !hasExcludedPattern;
    });

    let candidates = urls;
    if (topic) {
      const inTopic = urls.filter((url) => linkInfo[url].topics?.includes(topic));
      if (inTopic.length > 0) {
        candidates = inTopic;
      } else {
        console.warn(`🎲 No posts for topic "${topic}", rolling from everything`);
      }
    }

    if (candidates.length === 0) {
      // Fallback to home if no pages found
      return "/";
    }

    const randomUrl = random_from_list(candidates);
    return randomUrl || "/"; // Handle undefined case from random_from_list
  } catch (error) {
    console.error("🚨 Error getting random page URL:", error);
    return "/"; // Fallback to home on error
  }
}
