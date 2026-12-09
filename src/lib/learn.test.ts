import assert from "node:assert/strict";
import test from "node:test";
import { parseModelResponse, validatePrompt } from "./learn.ts";

test("validates and sanitizes learner prompts", () => {
  assert.equal(validatePrompt("  What is gravity?  "), "What is gravity?");
  assert.equal(validatePrompt("Neural\u0000 networks"), "Neural networks");
  assert.throws(() => validatePrompt(" \n "), /Enter a question/);
  assert.throws(() => validatePrompt("x".repeat(1001)), /1,000 characters/);
  assert.throws(() => validatePrompt(42), /Enter a question/);
});

test("parses JSON in a code fence and formats its response", () => {
  const result = parseModelResponse(
    '```json\n{"socraticReply":"A short introduction.\\n\\nWhat do you notice?","summaryBullets":["One","Two","Three","Four"],"definitions":[{"term":"Neuron","meaning":"A nerve cell."}],"sources":[]}\n```',
  );

  assert.equal(result.socraticReply, "A short introduction.\n\nWhat do you notice?");
  assert.deepEqual(result.summaryBullets, ["One", "Two", "Three"]);
  assert.deepEqual(result.definitions, [{ term: "Neuron", meaning: "A nerve cell." }]);
  assert.deepEqual(result.sources, []);
});

test("falls back to model text and merges safe grounding sources", () => {
  const result = parseModelResponse("The model returned plain text.", [
    { title: "Science site", url: "https://science.example/article" },
    { title: "Unsafe", url: "javascript:alert(1)" },
  ]);

  assert.equal(result.socraticReply, "The model returned plain text.");
  assert.equal(result.summaryBullets.length, 3);
  assert.deepEqual(result.sources, [
    { title: "Science site", url: "https://science.example/article" },
  ]);
});

test("extracts JSON wrapped in additional model text and trusts only grounded sources", () => {
  const result = parseModelResponse(
    'Result: {"socraticReply":"Think about this. Why?","summaryBullets":["A","B","C"],"definitions":[],"sources":[{"title":"Unverified","url":"https://unverified.example/"}]}',
    [{ title: "Grounded site", url: "https://example.com/" }],
  );

  assert.deepEqual(result.sources, [
    { title: "Grounded site", url: "https://example.com/" },
  ]);
});
