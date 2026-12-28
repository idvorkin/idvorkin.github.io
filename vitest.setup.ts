// This file contains setup code that will run before each test
import { afterAll, vi } from "vitest";
import { endTimersWithPage } from "./src/__tests__/page-timers";

// Define a simplified jQuery mock
const jQueryMock = vi.fn().mockImplementation((selector) => {
  return {
    length: selector ? 1 : 0,
    text: vi.fn().mockReturnThis(),
    html: vi.fn().mockReturnThis(),
    addClass: vi.fn().mockReturnThis(),
    removeClass: vi.fn().mockReturnThis(),
    toggleClass: vi.fn().mockReturnThis(),
    attr: vi.fn().mockReturnThis(),
    css: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    off: vi.fn().mockReturnThis(),
    click: vi.fn().mockReturnThis(),
    append: vi.fn().mockReturnThis(),
    find: vi.fn().mockReturnThis(),
  };
});

// Add static methods
jQueryMock.ajax = vi.fn().mockResolvedValue({});
jQueryMock.get = vi.fn().mockResolvedValue({});
jQueryMock.post = vi.fn().mockResolvedValue({});

// Make it available to tests
vi.stubGlobal("$", jQueryMock);
vi.stubGlobal("jQuery", jQueryMock);

// Mock window.location
Object.defineProperty(window, "location", {
  value: {
    href: "http://localhost:4000/",
    pathname: "/",
    search: "",
    hash: "",
    host: "localhost:4000",
    hostname: "localhost",
    protocol: "http:",
    origin: "http://localhost:4000",
    port: "4000",
    assign: vi.fn(),
    replace: vi.fn(),
    reload: vi.fn(),
  },
  writable: true,
});

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => {
      const keys = Object.keys(store);
      return keys[index] || null;
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  writable: true,
});

// Add any other global mocks or setup here

// happy-dom (20.7.0) holds a MutationObserver's callback only through a WeakRef,
// so a garbage collection in the middle of a test silently stops the observer.
// A browser keeps it for as long as the observed node lives. Hold it strongly here.
globalThis.WeakRef = class<T extends WeakKey> {
  readonly [Symbol.toStringTag] = "WeakRef";
  constructor(private target: T) {}
  deref(): T | undefined {
    return this.target;
  }
} as WeakRefConstructor;

// The globals' timers are Node's, so happy-dom does not stop them with its window.
// Hooks run last in, first out: this one ends them after a file's own cleanup.
afterAll(endTimersWithPage(globalThis));
