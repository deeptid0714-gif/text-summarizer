import test from "node:test";
import assert from "node:assert/strict";
import { generateFallbackSummary } from "../summarizer.mjs";

test("fallback summary returns meaningful output for sample text", () => {
  const text = [
    "The quick brown fox jumped over the lazy dog.",
    "This story is often used for typing practice because it uses every letter in the alphabet.",
    "It also helps illustrate the contrast between speed and stillness.",
  ].join(" ");

  const summary = generateFallbackSummary(text);

  assert.equal(typeof summary, "string");
  assert.ok(summary.length > 0);
  assert.match(summary.toLowerCase(), /fox|dog|typing|speed|stillness/);
});
