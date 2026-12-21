(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterStorage = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const KEYS = {
    enabled: "xwriter_enabled",
    wallpaper: "xwriter_wallpaper",
    handle: "xwriter_handle",
    drafts: "xwriter_drafts",
    posts: "xwriter_posts",
    collapsed: "xwriter_sidebar_collapsed",
  };

  const DEFAULTS = {
    xwriter_enabled: true,
    xwriter_wallpaper: null,
    xwriter_handle: null,
    xwriter_drafts: [],
    xwriter_posts: [],
    xwriter_sidebar_collapsed: false,
  };

  function hasChromeStorage() {
    return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  }

  function memoryArea(seed) {
    const data = { ...DEFAULTS, ...(seed || {}) };
    return {
      async get(keys) {
        if (!keys) return { ...data };
        const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
        const out = {};
        list.forEach((key) => {
          out[key] = Object.prototype.hasOwnProperty.call(data, key) ? data[key] : DEFAULTS[key];
        });
        return out;
      },
      async set(values) {
        Object.assign(data, values);
      },
      snapshot() {
        return { ...data };
      },
    };
  }

  function chromeArea() {
    return {
      get(keys) {
        return new Promise((resolve, reject) => {
          chrome.storage.local.get(keys, (result) => {
            const err = chrome.runtime && chrome.runtime.lastError;
            if (err) reject(err);
            else resolve(result || {});
          });
        });
      },
      set(values) {
        return new Promise((resolve, reject) => {
          chrome.storage.local.set(values, () => {
            const err = chrome.runtime && chrome.runtime.lastError;
            if (err) reject(err);
            else resolve();
          });
        });
      },
    };
  }

  function createStorage(area) {
    const backend = area || (hasChromeStorage() ? chromeArea() : memoryArea());

    async function getAll() {
      const stored = await backend.get(Object.values(KEYS));
      return {
        enabled: stored[KEYS.enabled] !== false,
        wallpaper: stored[KEYS.wallpaper] || null,
        handle: stored[KEYS.handle] || null,
        drafts: Array.isArray(stored[KEYS.drafts]) ? stored[KEYS.drafts] : [],
        posts: Array.isArray(stored[KEYS.posts]) ? stored[KEYS.posts] : [],
        collapsed: Boolean(stored[KEYS.collapsed]),
      };
    }

    async function setEnabled(enabled) {
      await backend.set({ [KEYS.enabled]: Boolean(enabled) });
    }

    async function setWallpaper(dataUrl) {
      await backend.set({ [KEYS.wallpaper]: dataUrl || null });
    }

    async function setHandle(handle) {
      await backend.set({ [KEYS.handle]: handle || null });
    }

    async function setDrafts(drafts) {
      await backend.set({ [KEYS.drafts]: drafts || [] });
    }

    async function setPosts(posts) {
      await backend.set({ [KEYS.posts]: posts || [] });
    }

    async function setCollapsed(collapsed) {
      await backend.set({ [KEYS.collapsed]: Boolean(collapsed) });
    }

    return {
      KEYS,
      getAll,
      setEnabled,
      setWallpaper,
      setHandle,
      setDrafts,
      setPosts,
      setCollapsed,
    };
  }

  return {
    KEYS,
    DEFAULTS,
    memoryArea,
    createStorage,
  };
});
