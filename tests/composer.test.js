const test = require("node:test");
const assert = require("node:assert/strict");
const Composer = require("../src/lib/composer.js");
const Handle = require("../src/lib/handle.js");
const Posts = require("../src/lib/posts.js");

test("character helpers enforce the 280 indicator rules", () => {
  assert.equal(Composer.MAX_CHARS, 280);
  assert.equal(Composer.graphemeLength("hello"), 5);
  assert.equal(Composer.remainingChars("hello"), 275);
  assert.equal(Composer.canSubmit("", false), false);
  assert.equal(Composer.canSubmit("hi", false), true);
  assert.equal(Composer.canSubmit("", true), true);
  assert.equal(Composer.canSubmit("x".repeat(281), false), false);
});

test("composer text normalization and matching", () => {
  assert.equal(Composer.normalizeComposerText("a\r\nb"), "a\nb");
  assert.equal(Composer.textsMatch("Hello   world", "hello world"), true);
  assert.equal(Composer.textsMatch("one", "two"), false);
});

test("button enablement reads disabled and aria-disabled", () => {
  assert.equal(Composer.isButtonEnabled(null), false);
  assert.equal(Composer.isButtonEnabled({ disabled: true, getAttribute: () => null }), false);
  assert.equal(
    Composer.isButtonEnabled({
      disabled: false,
      getAttribute: (name) => (name === "aria-disabled" ? "true" : null),
    }),
    false
  );
  assert.equal(
    Composer.isButtonEnabled({
      disabled: false,
      getAttribute: () => null,
    }),
    true
  );
});

test("handle parsing reads profile links and rejects reserved paths", () => {
  assert.equal(Handle.handleFromProfileHref("/Awdii"), "Awdii");
  assert.equal(Handle.handleFromProfileHref("https://x.com/writer"), "writer");
  assert.equal(Handle.handleFromProfileHref("/home"), null);
  assert.equal(Handle.sanitizeHandle("@bad-handle"), null);
});

test("post helpers upsert by status id and preview text", () => {
  const first = Posts.upsertPost([], {
    id: "local_1",
    text: "Forgot how much better Codex is",
    createdAt: 1,
  });
  const merged = Posts.upsertPost(first, {
    id: "status_9",
    text: "Forgot how much better Codex is",
    createdAt: 2,
    statusId: "9",
    url: "https://x.com/writer/status/9",
  });
  assert.equal(merged.length, 2);
  const updated = Posts.upsertPost(merged, {
    id: "status_9",
    text: "Forgot how much better Codex is",
    createdAt: 3,
    statusId: "9",
    url: "https://x.com/writer/status/9",
  });
  assert.equal(updated.length, 2);
  assert.equal(Posts.extractStatusId("/writer/status/42"), "42");
  assert.equal(Posts.previewText("Media post that is quite long ".repeat(4)).endsWith("…"), true);
});
