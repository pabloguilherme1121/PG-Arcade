import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const workerSource = readFileSync("public/service-worker.js", "utf8");
const scope = "https://example.test/PG-Arcade/";
const root = scope;

type FetchEventHarness = {
  request: Request;
  respondWith(promise: Promise<Response> | Response): void;
  waitUntil(promise: Promise<unknown>): void;
  response?: Promise<Response>;
  background: Promise<unknown>[];
};

const CACHE_NAME = "pg-arcade-2026-10-11-v6";
const COVER_CACHE_NAME = "pg-arcade-covers-2026-10-11-v1";

function createHarness(blockedPutUrl?: string, unavailableCache = false) {
  const entries = new Map<string, Response>();
  const coverEntries = new Map<string, Response>();
  const stores = new Map<string, Map<string, Response>>([
    [CACHE_NAME, entries],
    [COVER_CACHE_NAME, coverEntries],
  ]);
  const network = new Map<string, Response>();
  const handlers = new Map<string, (event: FetchEventHarness) => void>();
  const background: Promise<unknown>[] = [];
  let releasePut: (() => void) | undefined;
  const putGate = blockedPutUrl
    ? new Promise<void>((resolve) => {
        releasePut = resolve;
      })
    : Promise.resolve();

  const normalize = (request: Request | string) =>
    typeof request === "string" ? request : request.url;

  const getStore = (name: string) => {
    let store = stores.get(name);
    if (!store) {
      store = new Map<string, Response>();
      stores.set(name, store);
    }
    return store;
  };

  const makeCache = (store: Map<string, Response>) => ({
    async keys() {
      return [...store.keys()].map((url) => new Request(url));
    },
    async match(request: Request | string) {
      if (unavailableCache) throw new Error("Cache storage unavailable");
      return store.get(normalize(request))?.clone();
    },
    async put(request: Request | string, response: Response) {
      if (unavailableCache) throw new Error("Cache storage unavailable");
      const url = normalize(request);
      if (url === blockedPutUrl) await putGate;
      store.set(url, response.clone());
    },
    async delete(request: Request | string) {
      return store.delete(normalize(request));
    },
    async add(request: Request | string) {
      store.set(normalize(request), new Response("cached"));
    },
  });

  const context = vm.createContext({
    URL,
    Request,
    Response,
    Promise,
    Set,
    console,
    fetch: async (request: Request | string) =>
      network.get(normalize(request))?.clone() || new Response(normalize(request) === root
        ? '<script type="module" src="./assets/index.js"></script><link rel="stylesheet" href="./assets/index.css"><link rel="modulepreload" href="./assets/vendor.js"><link rel="icon" href="./icon.svg">'
        : `network:${normalize(request)}`, {
        status: 200,
        headers: { "content-type": "application/javascript" },
      }),
    caches: {
      async open(name: string) {
        return makeCache(getStore(name));
      },
      async keys() {
        return [...stores.keys()];
      },
      async delete(name: string) {
        return stores.delete(name);
      },
      async match(request: Request | string) {
        if (unavailableCache) throw new Error("Cache storage unavailable");
        const url = normalize(request);
        for (const store of stores.values()) {
          const hit = store.get(url);
          if (hit) return hit.clone();
        }
        return undefined;
      },
    },
    self: {
      registration: { scope },
      location: { origin: new URL(scope).origin },
      clients: { claim: async () => undefined },
      skipWaiting: async () => undefined,
      addEventListener(type: string, handler: (event: FetchEventHarness) => void) {
        handlers.set(type, handler);
      },
    },
  });

  vm.runInContext(workerSource, context);

  return {
    entries,
    coverEntries,
    stores,
    async install() {
      const pending: Promise<unknown>[] = [];
      handlers.get("install")?.({
        waitUntil(promise: Promise<unknown>) { pending.push(promise); },
      } as FetchEventHarness);
      await Promise.all(pending);
    },
    async activate() {
      const pending: Promise<unknown>[] = [];
      handlers.get("activate")?.({
        waitUntil(promise: Promise<unknown>) { pending.push(promise); },
      } as FetchEventHarness);
      await Promise.all(pending);
    },
    seed(url: string, body: string, contentType = "application/octet-stream", cacheName = CACHE_NAME) {
      getStore(cacheName).set(
        url,
        new Response(body, { headers: { "content-type": contentType } }),
      );
    },
    network,
    dispatchFetch(url: string, mode?: string) {
      const request = new Request(url);
      if (mode) Object.defineProperty(request, "mode", { value: mode });
      const event: FetchEventHarness = {
        request,
        respondWith(promise) {
          event.response = Promise.resolve(promise);
        },
        waitUntil(promise) {
          background.push(Promise.resolve(promise));
        },
        background,
      };
      handlers.get("fetch")?.(event);
      const response = event.response;
      if (!response) throw new Error("service worker did not respond");
      return { ...event, response };
    },
    releasePut() {
      releasePut?.();
    },
  };
}

describe("service worker runtime cache policy", () => {
  it("refreshes cached artwork without delaying the current response", async () => {
    const url = new URL("./covers/comum.svg", root).href;
    const harness = createHarness(url);
    harness.seed(url, "old artwork", "image/svg+xml", COVER_CACHE_NAME);
    harness.network.set(url, new Response("new artwork"));
    const event = harness.dispatchFetch(url);
    expect(await (await event.response).text()).toBe("old artwork");
    harness.releasePut();
    await Promise.all(event.background);
    expect(await harness.coverEntries.get(url)?.text()).toBe("new artwork");
    expect(harness.entries.has(url)).toBe(false);
  });
  it("preserves cached artwork when revalidation fails", async () => {
    const url = new URL("./covers/comum.svg", root).href;
    const harness = createHarness();
    harness.seed(url, "offline artwork", "image/svg+xml", COVER_CACHE_NAME);
    harness.network.set(url, new Response("unavailable", {status:503}));
    const event = harness.dispatchFetch(url);
    expect(await (await event.response).text()).toBe("offline artwork");
    await Promise.all(event.background);
    expect(await harness.coverEntries.get(url)?.text()).toBe("offline artwork");
    expect(harness.entries.has(url)).toBe(false);
  });
  it("isolates catalog covers in COVER_CACHE, bounds them to 100, and never evicts runtime game chunks", async () => {
    const harness = createHarness();
    await harness.install();
    const gameChunk = new URL("./assets/game-offline.js", root).href;
    harness.seed(gameChunk, "game-code", "application/javascript", CACHE_NAME);
    for (let index = 0; index < 105; index += 1) {
      const coverUrl = new URL(`./covers/game-${index}.svg`, root).href;
      const event = harness.dispatchFetch(coverUrl);
      await event.response;
      await event.background.at(-1);
    }
    expect(harness.coverEntries.size).toBe(100);
    expect(harness.coverEntries.has(new URL("./covers/game-0.svg", root).href)).toBe(false);
    expect(harness.coverEntries.has(new URL("./covers/game-104.svg", root).href)).toBe(true);
    expect(harness.entries.has(gameChunk)).toBe(true);
    expect([...harness.entries.keys()].some((url) => url.includes("/covers/"))).toBe(false);
  });
  it("cleans obsolete pg-arcade caches on activate while keeping current runtime, cover, and unrelated caches", async () => {
    const harness = createHarness();
    harness.seed(new URL("./old.js", root).href, "stale", "application/javascript", "pg-arcade-2026-10-05-v2");
    harness.seed(new URL("./other.js", root).href, "external", "application/javascript", "other-app-v1");
    await harness.activate();
    expect(harness.stores.has("pg-arcade-2026-10-05-v2")).toBe(false);
    expect(harness.stores.has(CACHE_NAME)).toBe(true);
    expect(harness.stores.has(COVER_CACHE_NAME)).toBe(true);
    expect(harness.stores.has("other-app-v1")).toBe(true);
  });
  it("serves artwork online when cache storage is unavailable", async () => {
    const harness = createHarness(undefined, true);
    const url = new URL("./covers/comum.svg", root).href;
    const event = harness.dispatchFetch(url);
    expect(await (await event.response).text()).toBe(`network:${url}`);
    await Promise.all(event.background);
  });

  it("serves online assets even when cache storage cannot be read or written", async () => {
    const harness = createHarness(undefined, true);
    const url = new URL("./assets/game.js", root).href;
    const event = harness.dispatchFetch(url);
    expect(await (await event.response).text()).toBe(`network:${url}`);
    await Promise.all(event.background);
  });
  it("does not let a slow older navigation overwrite the newer offline shell", async () => {
    const slowAsset = new URL("./assets/slow-shell.js", root).href;
    const harness = createHarness(slowAsset);
    await harness.install();
    harness.network.set(root, new Response('<script type="module" src="./assets/slow-shell.js"></script>'));
    const older = harness.dispatchFetch(root, "navigate");
    await older.response;
    harness.network.set(root, new Response('<script type="module" src="./assets/latest-shell.js"></script>'));
    const newer = harness.dispatchFetch(root, "navigate");
    await newer.response;
    await newer.background.at(-1);
    harness.releasePut();
    await Promise.all(older.background);
    expect(await harness.entries.get(root)?.text()).toContain("latest-shell.js");
  });
  it("protects a pending update from concurrent runtime eviction and trims after commit", async () => {
    const nextAsset = new URL("./assets/index-next.js", root).href;
    const nextVendor = new URL("./assets/vendor-next.js", root).href;
    const harness = createHarness(nextAsset);
    await harness.install();
    for (let index = 0; index < 120; index += 1)
      harness.seed(new URL(`./assets/runtime-${index}.js`, root).href, "chunk");
    harness.network.set(root, new Response('<script type="module" src="./assets/index-next.js"></script><link rel="modulepreload" href="./assets/vendor-next.js">'));
    const navigation = harness.dispatchFetch(root, "navigate");
    await navigation.response;
    await expect.poll(() => harness.entries.has(nextVendor)).toBe(true);
    for (let index = 0; index < 130; index += 1) {
      const runtime = harness.dispatchFetch(new URL(`./assets/fresh-${index}.js`, root).href);
      await runtime.response;
      await runtime.background.at(-1);
    }
    expect(harness.entries.has(nextVendor)).toBe(true);
    harness.releasePut();
    await Promise.all(navigation.background);
    expect(harness.entries.has(nextAsset)).toBe(true);
    expect(harness.entries.size).toBeLessThanOrEqual(123);
  });
  it("evicts obsolete entry bundles while preserving the committed offline shell", async () => {
    const harness = createHarness();
    await harness.install();
    for (let index = 0; index < 130; index += 1) {
      harness.seed(new URL(`./assets/index-old-${index}.js`, root).href, "obsolete");
    }
    const event = harness.dispatchFetch(new URL("./assets/fresh.js", root).href);
    await event.response;
    await Promise.all(event.background);
    expect(harness.entries.size).toBeLessThanOrEqual(124);
    expect(harness.entries.has(new URL("./assets/index.js", root).href)).toBe(true);
    expect(harness.entries.has(new URL("./assets/index.css", root).href)).toBe(true);
    expect(harness.entries.has(new URL("./assets/vendor.js", root).href)).toBe(true);
    expect(harness.entries.has(new URL("./assets/index-old-0.js", root).href)).toBe(false);
  });
  it("keeps the old offline HTML when a new navigation shell asset fails", async () => {
    const harness = createHarness();
    harness.seed(root, "old HTML", "text/html");
    const nextAsset = new URL("./assets/index-next.js", root).href;
    harness.network.set(root, new Response('<script type="module" src="./assets/index-next.js"></script>'));
    harness.network.set(nextAsset, new Response("missing", { status: 404 }));
    const event = harness.dispatchFetch(root, "navigate");
    expect(await (await event.response).text()).toContain("index-next.js");
    await Promise.all(event.background);
    expect(await harness.entries.get(root)?.text()).toBe("old HTML");
  });

  it("returns new navigation HTML promptly and commits it only after its shell assets", async () => {
    const nextAsset = new URL("./assets/index-next.js", root).href;
    const harness = createHarness(nextAsset);
    harness.seed(root, "old HTML", "text/html");
    const nextHtml = '<script type="module" src="./assets/index-next.js"></script><link rel="modulepreload" href="./assets/vendor-next.js">';
    harness.network.set(root, new Response(nextHtml));
    const event = harness.dispatchFetch(root, "navigate");
    expect(await (await event.response).text()).toBe(nextHtml);
    expect(await harness.entries.get(root)?.clone().text()).toBe("old HTML");
    harness.releasePut();
    await Promise.all(event.background);
    expect(await harness.entries.get(root)?.text()).toBe(nextHtml);
    expect(harness.entries.has(nextAsset)).toBe(true);
    expect(harness.entries.has(new URL("./assets/vendor-next.js", root).href)).toBe(true);
  });
  it("installs the complete initial shell before controlling the first visit", async () => {
    const harness = createHarness();
    await harness.install();
    expect([...harness.entries.keys()]).toEqual(expect.arrayContaining([
      root, new URL("./assets/index.js", root).href,
      new URL("./assets/index.css", root).href,
      new URL("./assets/vendor.js", root).href,
    ]));
    expect(harness.entries.has(new URL("./icon.svg", root).href)).toBe(false);
  });
  it("keeps the root shell assets while limiting non-shell runtime entries to 120", async () => {
    const harness = createHarness();
    const appJs = new URL("./assets/index.js", root).href;
    const appCss = new URL("./assets/index.css", root).href;
    const sharedModule = new URL("./assets/jsx-runtime.js", root).href;

    harness.seed(
      root,
      '<!doctype html><link rel="stylesheet" href="./assets/index.css"><script type="module" src="./assets/index.js"></script><link rel="modulepreload" href="./assets/jsx-runtime.js">',
      "text/html",
    );
    harness.seed(appJs, "app", "application/javascript");
    harness.seed(appCss, "css", "text/css");
    harness.seed(sharedModule, "module", "application/javascript");

    for (let index = 0; index < 120; index += 1) {
      harness.seed(new URL(`./assets/runtime-${index}.js`, root).href, "chunk");
    }

    const event = harness.dispatchFetch(
      new URL("./assets/runtime-new.js", root).href,
    );
    await event.response;
    await Promise.all(event.background);

    expect(harness.entries.has(root)).toBe(true);
    expect(harness.entries.has(appJs)).toBe(true);
    expect(harness.entries.has(appCss)).toBe(true);
    expect(harness.entries.has(sharedModule)).toBe(true);
    expect(
      harness.entries.has(new URL("./assets/runtime-new.js", root).href),
    ).toBe(true);

    const protectedUrls = new Set([root, appJs, appCss, sharedModule]);
    const runtimeCount = [...harness.entries.keys()].filter(
      (url) => !protectedUrls.has(url),
    ).length;
    expect(runtimeCount).toBeLessThanOrEqual(120);
  });

  it("returns a network response before a slow cache write completes", async () => {
    const assetUrl = new URL("./assets/slow.js", root).href;
    const harness = createHarness(assetUrl);
    harness.seed(
      root,
      '<!doctype html><script type="module" src="./assets/index.js"></script>',
      "text/html",
    );

    const event = harness.dispatchFetch(assetUrl);
    const responseWonRace = await Promise.race([
      event.response.then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]);

    expect(responseWonRace).toBe(true);

    harness.releasePut();
    await event.response;
    await Promise.all(event.background);
  });
});
