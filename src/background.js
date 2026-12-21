const DEFAULTS = {
  xwriter_enabled: true,
  xwriter_wallpaper: null,
  xwriter_handle: null,
  xwriter_drafts: [],
  xwriter_posts: [],
  xwriter_sidebar_collapsed: false,
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(Object.keys(DEFAULTS), (stored) => {
    const next = {};
    Object.keys(DEFAULTS).forEach((key) => {
      if (typeof stored[key] === "undefined") next[key] = DEFAULTS[key];
    });
    if (Object.keys(next).length) chrome.storage.local.set(next);
  });
});
