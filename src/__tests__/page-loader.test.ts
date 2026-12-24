import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the autocomplete-js UI shell (search itself runs locally)
vi.stubGlobal("window", {
  "@algolia/autocomplete-js": {
    autocomplete: vi.fn(),
  },
});

// Mock the dependencies
vi.mock("../../src/random-prompter", () => ({
  add_sunburst: vi.fn(),
  add_random_prompts: vi.fn(),
  TreeNode: vi.fn((props) => props),
  shuffle: vi.fn((arr) => arr),
}));

vi.mock("../../src/index", () => ({
  get_link_info: vi.fn().mockResolvedValue({
    "https://example.com": {
      url: "https://example.com",
      title: "Example Page",
      description: "This is an example page",
      file_path: "example.md",
      outgoing_links: [],
      incoming_links: [],
      redirect_url: "",
      doc_size: 1000,
      last_modified: "2023-01-01",
    },
  }),
  append_randomizer_div: vi.fn(),
  random_from_list: vi.fn((list) => list[0]),
}));

vi.mock("../../src/blogger_import.js", () => ({
  add_imported_blog_posts: vi.fn(),
  add_eulogy_roles: vi.fn(),
}));

// Mock jQuery
global.$ = vi.fn();

// Import the functions to test after mocking
import {
  SevenHabits,
  ThingsIEnjoy,
  heatmap_base,
  ideal_color,
  load_7_habits,
  load_balance,
  load_enjoy2,
  load_ig66,
  load_plotly,
  load_random_eulogy,
  makePostPreviewHTML,
  make_balance_chart_by_desired_time_rest,
  make_balance_chart_by_work,
  make_radar_map,
  make_random_post_html,
  months,
  row_height,
} from "../../src/page-loader";

import { add_eulogy_roles, add_imported_blog_posts } from "../../src/blogger_import.js";
import { append_randomizer_div, get_link_info, random_from_list } from "../../src/index";
// Import mocked dependencies for assertions
import { add_random_prompts, add_sunburst } from "../../src/random-prompter";

describe("Page Loader", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock Plotly for each test
    global.Plotly = {
      newPlot: vi.fn().mockResolvedValue({}),
    };
  });

  describe("makePostPreviewHTML", () => {
    it("should generate correct HTML for a post preview", () => {
      const post = {
        url: "/sample-post",
        title: "Sample Post",
        description: "This is a sample post",
      };

      const result = makePostPreviewHTML(post);

      expect(result).toContain("<a href='/sample-post'}");
      expect(result).toContain("Sample Post</a>");
      expect(result).toContain("This is a sample post");
      expect(result).toContain("<audio id='");
      expect(result).toContain("🔈</a>");
    });

    it("should encode URLs correctly", () => {
      const post = {
        url: "/path/with spaces/and&symbols",
        title: "Test Post",
        description: "Description",
      };

      const result = makePostPreviewHTML(post);

      // Check that '/' were replaced with '_' in the audio filename
      expect(result).toContain("/path/with spaces/and&symbols.mp3".replace(/\//g, "_"));
    });
  });

  describe("make_random_post_html", () => {
    it("should generate HTML for a random post", async () => {
      const mockLinkInfoProvider = vi.fn().mockResolvedValue({
        "https://example.com": {
          url: "https://example.com",
          title: "Example Page",
          description: "This is an example page",
        },
      });

      const mockRandomSelector = vi.fn().mockReturnValue({
        url: "https://example.com",
        title: "Example Page",
        description: "This is an example page",
      });

      const result = await make_random_post_html(mockLinkInfoProvider, mockRandomSelector);

      expect(mockLinkInfoProvider).toHaveBeenCalled();
      expect(mockRandomSelector).toHaveBeenCalled();
      expect(result).toContain("Example Page");
      expect(result).toContain("This is an example page");
    });

    it("should handle errors gracefully", async () => {
      const mockLinkInfoProvider = vi.fn().mockRejectedValue(new Error("Test error"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await make_random_post_html(mockLinkInfoProvider);

      expect(consoleSpy).toHaveBeenCalled();
      expect(result).toContain("Could not load random post");

      consoleSpy.mockRestore();
    });
  });

  describe("load_random_eulogy", () => {
    it("should load random eulogy roles", () => {
      const mockEulogyLoader = vi.fn();

      load_random_eulogy("#element1", "#element2", "#element3", mockEulogyLoader);

      expect(mockEulogyLoader).toHaveBeenCalledTimes(3);
      expect(mockEulogyLoader).toHaveBeenCalledWith("#element1");
      expect(mockEulogyLoader).toHaveBeenCalledWith("#element2");
      expect(mockEulogyLoader).toHaveBeenCalledWith("#element3");
    });

    it("should use default element IDs if not provided", () => {
      const mockEulogyLoader = vi.fn();

      load_random_eulogy(undefined, undefined, undefined, mockEulogyLoader);

      expect(mockEulogyLoader).toHaveBeenCalledWith("#e1");
      expect(mockEulogyLoader).toHaveBeenCalledWith("#e2");
      expect(mockEulogyLoader).toHaveBeenCalledWith("#e3");
    });

    it("should handle errors gracefully", () => {
      const mockEulogyLoader = vi.fn().mockImplementation(() => {
        throw new Error("Test error");
      });
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      load_random_eulogy("#e1", "#e2", "#e3", mockEulogyLoader);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("load_enjoy2", () => {
    it("should load content for the Enjoy page", () => {
      const mockSunburstAdder = vi.fn();
      const mockPromptsAdder = vi.fn();
      const mockPostsAdder = vi.fn();
      const mockEulogyAdder = vi.fn();
      const mockRandomizerAppender = vi.fn();

      load_enjoy2(mockSunburstAdder, mockPromptsAdder, mockPostsAdder, mockEulogyAdder, mockRandomizerAppender);

      expect(mockSunburstAdder).toHaveBeenCalledWith("sunburst", "sunburst_text", expect.any(Object));
      expect(mockPromptsAdder).toHaveBeenCalled();
      expect(mockPostsAdder).toHaveBeenCalled();
      expect(mockEulogyAdder).toHaveBeenCalledWith("#random-eulogy-role");
      expect(mockRandomizerAppender).toHaveBeenCalledWith("#random-blog-posts", expect.any(Function));
    });

    it("should handle errors gracefully", () => {
      const mockSunburstAdder = vi.fn().mockImplementation(() => {
        throw new Error("Test error");
      });
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      load_enjoy2(mockSunburstAdder);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("load_plotly", () => {
    // Pages without a Plotly <script> of their own (/balance, /7-habits) showed no charts.
    const fakeDocument = () => {
      const script: Record<string, any> = {};
      const doc = { createElement: vi.fn(() => script), head: { appendChild: vi.fn() } };
      return { doc: doc as unknown as Document, script, added: doc.head.appendChild };
    };

    it("uses the page's own copy when there is one", async () => {
      const { doc, added } = fakeDocument();
      expect(await load_plotly(doc)).toBe(global.Plotly);
      expect(added).not.toHaveBeenCalled();
    });

    it("fetches a pinned copy when there is none", async () => {
      const { doc, script, added } = fakeDocument();
      global.Plotly = undefined;
      const loading = load_plotly(doc);
      expect(added).toHaveBeenCalledWith(script);
      expect(script.src).toMatch(/plotly-\d+\.\d+\.\d+\.min\.js$/);
      expect(script.integrity).toMatch(/^sha384-/);
      const plotly = { newPlot: vi.fn() };
      global.Plotly = plotly;
      script.onload();
      expect(await loading).toBe(plotly);
    });

    it("says so when it cannot be fetched", async () => {
      const { doc, script } = fakeDocument();
      global.Plotly = undefined;
      const loading = load_plotly(doc);
      script.onerror();
      await expect(loading).rejects.toThrow("Plotly did not load");
    });
  });

  describe("load_7_habits", () => {
    it("draws the sunburst once Plotly is there", async () => {
      const order: string[] = [];
      const sunburst = vi.fn(async () => {
        order.push("sunburst");
        return null;
      });
      const prompts = vi.fn();

      await load_7_habits(sunburst as any, prompts, async () => order.push("plotly"));

      expect(order).toEqual(["plotly", "sunburst"]);
      expect(sunburst).toHaveBeenCalledWith("sunburst", "sunburst_text", expect.any(Object));
      expect(prompts).toHaveBeenCalled();
    });

    it("keeps the prompts when Plotly cannot be fetched", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const prompts = vi.fn();
      const sunburst = vi.fn();

      await load_7_habits(sunburst, prompts, () => Promise.reject(new Error("offline")));

      expect(prompts).toHaveBeenCalled();
      expect(sunburst).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe("load_ig66", () => {
    it("should load content for the IG66 page", () => {
      const mockPostsAdder = vi.fn();

      load_ig66(mockPostsAdder);

      expect(mockPostsAdder).toHaveBeenCalled();
    });

    it("should handle errors gracefully", () => {
      const mockPostsAdder = vi.fn().mockImplementation(() => {
        throw new Error("Test error");
      });
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      load_ig66(mockPostsAdder);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("load_balance", () => {
    it("hands Plotly to each of the three charts", async () => {
      const [rest, work, radar] = [vi.fn(), vi.fn(), vi.fn()];
      const plotly = { newPlot: vi.fn() };

      await load_balance(rest, work, radar, async () => plotly);

      expect(rest).toHaveBeenCalledWith("balance-heatmap-rest", plotly);
      expect(work).toHaveBeenCalledWith("balance-heatmap-work", plotly);
      expect(radar).toHaveBeenCalledWith("balance-radar-map-ideal", plotly);
    });

    it("draws all three with nothing passed in", async () => {
      await load_balance();
      expect(global.Plotly.newPlot.mock.calls.map(([div]) => div).sort()).toEqual([
        "balance-heatmap-rest",
        "balance-heatmap-work",
        "balance-radar-map-ideal",
      ]);
    });

    it("logs an error and does not throw", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      await load_balance(undefined, undefined, undefined, () => Promise.reject(new Error("offline")));
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe("make_radar_map", () => {
    it("should create a radar map visualization", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockResolvedValue({}),
      };

      await make_radar_map("test-div", mockPlotly);

      expect(mockPlotly.newPlot).toHaveBeenCalledWith(
        "test-div",
        expect.any(Array),
        expect.any(Object),
        expect.any(Object),
      );
    });

    it("should handle missing Plotly", async () => {
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Set Plotly to undefined for this test
      global.Plotly = undefined;

      await make_radar_map("test-div");

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it("should handle errors gracefully", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockRejectedValue(new Error("Test error")),
      };
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      await make_radar_map("test-div", mockPlotly);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("make_balance_chart_by_work", () => {
    it("should create a work balance chart", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockResolvedValue({}),
      };

      await make_balance_chart_by_work("test-div", mockPlotly);

      expect(mockPlotly.newPlot).toHaveBeenCalledWith(
        "test-div",
        expect.any(Array),
        expect.any(Object),
        expect.any(Object),
      );
    });

    it("should handle missing Plotly", async () => {
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Set Plotly to undefined for this test
      global.Plotly = undefined;

      await make_balance_chart_by_work("test-div");

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it("should handle errors gracefully", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockRejectedValue(new Error("Test error")),
      };
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      await make_balance_chart_by_work("test-div", mockPlotly);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("make_balance_chart_by_desired_time_rest", () => {
    it("should create a rest time chart", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockResolvedValue({}),
      };

      await make_balance_chart_by_desired_time_rest("test-div", mockPlotly);

      expect(mockPlotly.newPlot).toHaveBeenCalledWith(
        "test-div",
        expect.any(Array),
        expect.any(Object),
        expect.any(Object),
      );
    });

    it("should handle missing Plotly", async () => {
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Set Plotly to undefined for this test
      global.Plotly = undefined;

      await make_balance_chart_by_desired_time_rest("test-div");

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it("should handle errors gracefully", async () => {
      const mockPlotly = {
        newPlot: vi.fn().mockRejectedValue(new Error("Test error")),
      };
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      await make_balance_chart_by_desired_time_rest("test-div", mockPlotly);

      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe("SevenHabits", () => {
    it("should create a tree with the correct structure", () => {
      const sevenHabits = new SevenHabits();
      const tree = sevenHabits.get_tree();

      expect(tree.name).toBe("7H ");
      expect(tree.children.length).toBe(8);
      expect(tree.children[1].name).toBe("Be Proactive");
      expect(tree.children[7].name).toBe("Sharpen the Saw");
    });
  });

  describe("ThingsIEnjoy", () => {
    it("should create a tree with the correct structure", () => {
      const thingsIEnjoy = new ThingsIEnjoy();
      const tree = thingsIEnjoy.get_tree();

      expect(tree.name).toBe("Invest in");
      expect(tree.children.length).toBe(5);

      // Check that all expected categories exist
      const categoryNames = tree.children.map((child) => child.name);
      expect(categoryNames).toContain("Health");
      expect(categoryNames).toContain("Magic");
      expect(categoryNames).toContain("Hobbies");
      expect(categoryNames).toContain("Relationships");
      expect(categoryNames).toContain("Joy");
    });
  });

  describe("Constants", () => {
    it("should export the correct constants", () => {
      expect(months.length).toBe(12);
      expect(months[0]).toBe("Jan");
      expect(months[11]).toBe("Dec");

      expect(row_height).toBe(20);
      expect(heatmap_base).toBe(100);
      expect(ideal_color).toBe("#00BF00");
    });
  });
});
