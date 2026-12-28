import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { limited, verdict } from "../eval/gemini-train-dev.mjs";

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "gem-")), "requests.jsonl");
const quick = { gap: 0, sleep: async () => {} };

test("the verdict goes by the whole interval, and a bound of exactly 2.0 is unsettled", () => {
  assert.equal(verdict({ lo: -1, hi: 1.99 }), "close enough");
  assert.equal(verdict({ lo: 2.01, hi: 6 }), "failed");
  assert.equal(verdict({ lo: 2, hi: 6 }), "unsettled");
  assert.equal(verdict({ lo: 0, hi: 2 }), "unsettled");
  assert.equal(verdict({ lo: 1.3, hi: 8.1 }), "unsettled");
});

test("requests stop at the daily cap, counted across restarts, failures included", async () => {
  const log = tmp();
  let sent = 0;
  const post = async () => { sent++; if (sent === 1) throw new Error("network"); return { status: 200, json: {} }; };
  await assert.rejects(limited(post, log, { ...quick, cap: 3 })(), /network/);
  await limited(post, log, { ...quick, cap: 3 })();
  const again = limited(post, log, { ...quick, cap: 3 });
  await again();
  await assert.rejects(again(), (e) => e.fatal && /free tier/.test(e.message));
  assert.equal(sent, 3);
});

test("a used-up daily quota stops the run instead of counting against the receipt", async () => {
  const post = async () => ({ status: 429, json: { error: { details: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] } } });
  await assert.rejects(limited(post, tmp(), quick)(), (e) => e.fatal && !/^request failed/.test(e.message));
});
