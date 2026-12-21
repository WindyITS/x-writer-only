const test = require("node:test");
const assert = require("node:assert/strict");
const Drafts = require("../src/lib/drafts.js");
const Storage = require("../src/lib/storage.js");

test("draft store saves, updates, lists, and deletes", () => {
  const store = Drafts.createDraftStore([]);
  const first = store.save("hello world");
  assert.equal(store.list().length, 1);
  assert.equal(store.get(first.id).text, "hello world");

  const updated = store.save("hello again", first.id);
  assert.equal(updated.id, first.id);
  assert.equal(store.get(first.id).text, "hello again");

  store.save("second draft");
  assert.equal(store.list().length, 2);
  assert.equal(store.remove(first.id), true);
  assert.equal(store.list().length, 1);
  assert.equal(store.remove("missing"), false);
});

test("draft previews collapse whitespace and truncate", () => {
  assert.equal(Drafts.previewText("   "), "Empty draft");
  assert.equal(Drafts.previewText("short"), "short");
  assert.match(Drafts.previewText("a".repeat(80), 10), /…$/);
});

test("storage adapter persists drafts locally", async () => {
  const area = Storage.memoryArea();
  const storage = Storage.createStorage(area);
  const store = Drafts.createDraftStore([]);
  store.save("keep this");
  await storage.setDrafts(store.list());
  const loaded = await storage.getAll();
  assert.equal(loaded.drafts.length, 1);
  assert.equal(loaded.drafts[0].text, "keep this");
  assert.equal(loaded.enabled, true);
});
