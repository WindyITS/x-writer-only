(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterDrafts = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function now() {
    return Date.now();
  }

  function makeId() {
    return "draft_" + now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function cloneDrafts(drafts) {
    return (drafts || []).map((draft) => ({
      id: draft.id,
      text: String(draft.text || ""),
      createdAt: draft.createdAt,
      updatedAt: draft.updatedAt,
    }));
  }

  function sortDrafts(drafts) {
    return cloneDrafts(drafts).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function createDraftStore(initial) {
    let drafts = sortDrafts(initial);

    function list() {
      return sortDrafts(drafts);
    }

    function get(id) {
      return drafts.find((draft) => draft.id === id) || null;
    }

    function save(text, id) {
      const value = String(text || "");
      const timestamp = now();
      if (id) {
        const existing = drafts.find((draft) => draft.id === id);
        if (existing) {
          existing.text = value;
          existing.updatedAt = timestamp;
          drafts = sortDrafts(drafts);
          return { ...existing };
        }
      }
      const draft = {
        id: makeId(),
        text: value,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      drafts = sortDrafts([draft, ...drafts]);
      return { ...draft };
    }

    function remove(id) {
      const before = drafts.length;
      drafts = drafts.filter((draft) => draft.id !== id);
      return drafts.length !== before;
    }

    function replaceAll(next) {
      drafts = sortDrafts(next);
      return list();
    }

    return { list, get, save, remove, replaceAll };
  }

  function previewText(text, max) {
    const limit = max || 42;
    const compact = String(text || "").replace(/\s+/g, " ").trim();
    if (!compact) return "Empty draft";
    if (compact.length <= limit) return compact;
    return compact.slice(0, limit - 1) + "…";
  }

  return {
    createDraftStore,
    sortDrafts,
    previewText,
    makeId,
  };
});
