import assert from "node:assert/strict";
import {
  isRetryableScrapeFailure,
  scrapeWithServerFallback,
} from "../public/js/modules/serverFallback.js";

assert.equal(isRetryableScrapeFailure({ status: false, message: "Invalid URL" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 404, message: "Not found" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 503, message: "Service unavailable" }), true);
assert.equal(isRetryableScrapeFailure({ status: false, message: "Network timeout" }), true);
assert.equal(
  isRetryableScrapeFailure({
    status: false,
    message: "Invalid link or failed to fetch data from tiktokio.",
  }),
  true,
  "A scraper's ambiguous fetch failure must reach the backup endpoint",
);
assert.equal(isRetryableScrapeFailure({ status: false, message: "Invalid link" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 400, message: "Bad request" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 410, message: "Gone" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 429, message: "Invalid URL" }), true);

assert.equal(isRetryableScrapeFailure({ status: false, message: "Rate limit reached" }), true);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 403, message: "Private video" }), false);
assert.equal(isRetryableScrapeFailure({ status: false, statusCode: 403, message: "Access denied by endpoint" }), true);

const calls = [];
const success = await scrapeWithServerFallback(
  async (source) => calls.push(`source:${source}`),
  async () => {
    calls.push("scrape:primary");
    return { status: true, result: { downloads: [] } };
  },
  "https://example.com/video",
  "primary",
  "backup",
);
assert.equal(success.status, true);
assert.deepEqual(calls, ["source:primary", "scrape:primary"]);

const fallbackCalls = [];
let activeSource = "";
const fallback = await scrapeWithServerFallback(
  async (source) => {
    activeSource = source;
    fallbackCalls.push(`source:${source}`);
  },
  async () => {
    fallbackCalls.push(`scrape:${activeSource}`);
    return activeSource === "primary"
      ? { status: false, message: "Network timeout" }
      : { status: true, result: { downloads: [] } };
  },
  "https://example.com/video",
  "primary",
  "backup",
);
assert.equal(fallback.status, true);
assert.deepEqual(fallbackCalls, [
  "source:primary",
  "scrape:primary",
  "source:backup",
  "scrape:backup",
]);

const contentCalls = [];
const contentFailure = await scrapeWithServerFallback(
  async (source) => contentCalls.push(`source:${source}`),
  async () => ({ status: false, message: "This video is private" }),
  "https://example.com/private",
  "primary",
  "backup",
);
assert.equal(contentFailure.status, false);
assert.deepEqual(contentCalls, ["source:primary"]);

console.log("All scraper fallback tests passed!");
