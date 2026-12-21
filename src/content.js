(function () {
  const Routing = globalThis.XWriterRouting;
  const Handle = globalThis.XWriterHandle;
  const Composer = globalThis.XWriterComposer;
  const Drafts = globalThis.XWriterDrafts;
  const Posts = globalThis.XWriterPosts;
  const Storage = globalThis.XWriterStorage;
  const Overlay = globalThis.XWriterOverlay;

  if (!Routing || !Handle || !Composer || !Drafts || !Posts || !Storage || !Overlay) {
    return;
  }

  const storage = Storage.createStorage();
  const draftStore = Drafts.createDraftStore([]);

  const state = {
    enabled: true,
    paused: false,
    collapsed: false,
    handle: null,
    wallpaper: null,
    posts: [],
    media: [],
    posting: false,
    mode: "overlay",
    routeReason: "home",
    activeDraftId: null,
    toastTimer: null,
  };

  let root = null;
  let lastHref = "";
  let applyingRoute = false;
  let handlePoll = null;

  function defaultWallpaperUrl() {
    try {
      return chrome.runtime.getURL("assets/wallpaper.jpg");
    } catch (_err) {
      return "";
    }
  }

  function currentPath() {
    return Routing.normalizePath(location.pathname);
  }

  function textarea() {
    return root && root.querySelector('[data-role="textarea"]');
  }

  function currentText() {
    const field = textarea();
    return field ? field.value : "";
  }

  function setHtmlMode(mode) {
    const html = document.documentElement;
    html.classList.toggle("xwriter-enabled", state.enabled && mode !== "passthrough" && mode !== "off");
    html.classList.toggle("xwriter-mode-overlay", state.enabled && mode === "overlay" && !state.paused);
    html.classList.toggle("xwriter-mode-native", state.enabled && mode === "native" && !state.paused);
    html.classList.toggle("xwriter-paused", state.enabled && state.paused);
  }

  function ensureRoot() {
    if (root && document.documentElement.contains(root)) return root;
    root = Overlay.createOverlay();
    document.documentElement.appendChild(root);
    bindRootEvents();
    Overlay.setCollapsed(root, state.collapsed);
    Overlay.setWallpaper(root, state.wallpaper || defaultWallpaperUrl());
    refreshLists();
    refreshComposer();
    return root;
  }

  function refreshLists() {
    if (!root) return;
    Overlay.renderDrafts(root, draftStore.list(), Drafts.previewText);
    Overlay.renderPosts(root, state.posts, Posts.previewText);
  }

  function refreshComposer() {
    if (!root) return;
    Overlay.renderMedia(root, state.media);
    Overlay.updateComposerState(root, currentText(), state.media.length > 0, Composer);
  }

  function toast(message, isError) {
    ensureRoot();
    Overlay.showToast(root, message, isError);
  }

  function persistDrafts() {
    return storage.setDrafts(draftStore.list());
  }

  function persistPosts() {
    return storage.setPosts(state.posts);
  }

  async function detectAndCacheHandle() {
    const found = Handle.detectHandleFromDocument(document);
    if (found && found !== state.handle) {
      state.handle = found;
      await storage.setHandle(found);
    }
    return state.handle;
  }

  function spaNavigate(path) {
    const target = path.startsWith("http") ? path : path;
    const absolute = target.startsWith("http") ? target : location.origin + target;
    const link = document.querySelector('a[href="' + path + '"]');
    if (link) {
      link.click();
      return;
    }
    if (location.href === absolute) {
      applyRoute();
      return;
    }
    history.pushState({ xwriter: true }, "", path);
    window.dispatchEvent(new PopStateEvent("popstate", { state: { xwriter: true } }));
    applyRoute();
  }

  function looksLikeUnresolvedProfile(path) {
    const parts = Routing.normalizePath(path).split("/").filter(Boolean);
    if (!parts.length) return false;
    const first = parts[0].toLowerCase();
    if (Routing.RESERVED_PATHS.has(first)) return false;
    return parts.length === 1 || (parts.length === 2 && ["with_replies", "media", "likes", "highlights"].includes(parts[1]));
  }

  async function applyRoute() {
    if (applyingRoute) return;
    applyingRoute = true;
    try {
      if (!state.enabled) {
        teardownVisuals();
        return;
      }

      ensureRoot();
      await detectAndCacheHandle();

      let classification = Routing.classifyRoute(currentPath(), state.handle);

      if (
        classification.mode === "redirect" &&
        !state.handle &&
        looksLikeUnresolvedProfile(currentPath())
      ) {
        classification = { mode: "native", path: currentPath(), reason: "own-profile-pending" };
      }

      if (classification.mode === "redirect") {
        if (currentPath() !== "/home") {
          applyingRoute = false;
          spaNavigate("/home");
          return;
        }
        classification = { mode: "overlay", path: "/home", reason: "home" };
      }

      state.mode = classification.mode;
      state.routeReason = classification.reason;
      setHtmlMode(classification.mode);
      Overlay.setMode(root, classification.mode, state.paused);

      if (classification.reason === "own-profile" || classification.reason === "own-profile-pending") {
        syncPostsFromDom();
      }
    } finally {
      applyingRoute = false;
    }
  }

  function teardownVisuals() {
    const html = document.documentElement;
    html.classList.remove(
      "xwriter-enabled",
      "xwriter-mode-overlay",
      "xwriter-mode-native",
      "xwriter-paused"
    );
    if (root) root.hidden = true;
  }

  function syncPostsFromDom() {
    if (!state.handle) return;
    const scraped = Posts.scrapeOwnPosts(document, state.handle);
    if (!scraped.length) return;
    state.posts = Posts.mergeScrapedPosts(state.posts, scraped);
    persistPosts();
    refreshLists();
  }

  function focusComposer(clear) {
    const field = textarea();
    if (!field) return;
    if (clear) {
      field.value = "";
      state.activeDraftId = null;
      state.media = [];
    }
    refreshComposer();
    field.focus();
  }

  async function goHomeAndCompose(clear) {
    state.paused = false;
    if (currentPath() !== "/home" && currentPath() !== "/") {
      spaNavigate("/home");
    }
    await applyRoute();
    focusComposer(clear);
  }

  async function saveDraft() {
    const text = currentText().trim();
    if (!text) {
      toast("Write something before saving a draft", true);
      return;
    }
    const saved = draftStore.save(text, state.activeDraftId);
    state.activeDraftId = saved.id;
    await persistDrafts();
    refreshLists();
    toast("Draft saved");
  }

  async function loadDraft(id) {
    const draft = draftStore.get(id);
    if (!draft) return;
    await goHomeAndCompose(false);
    const field = textarea();
    field.value = draft.text;
    state.activeDraftId = draft.id;
    refreshComposer();
    field.focus();
  }

  async function deleteDraft(id) {
    draftStore.remove(id);
    if (state.activeDraftId === id) state.activeDraftId = null;
    await persistDrafts();
    refreshLists();
  }

  function insertEmoji(emoji) {
    const field = textarea();
    const start = field.selectionStart || field.value.length;
    const end = field.selectionEnd || field.value.length;
    field.value = field.value.slice(0, start) + emoji + field.value.slice(end);
    const caret = start + emoji.length;
    field.setSelectionRange(caret, caret);
    field.focus();
    refreshComposer();
  }

  async function waitForNativeComposer() {
    return Composer.waitFor(() => Composer.findEditable(document), 10000, 100);
  }

  async function resolvePostedStatus(text) {
    try {
      await Composer.waitFor(() => {
        const scraped = Posts.scrapeOwnPosts(document, state.handle);
        return scraped.find((post) => Composer.textsMatch(post.text, text)) || null;
      }, 6000, 200);
    } catch (_err) {
      return null;
    }
    const scraped = Posts.scrapeOwnPosts(document, state.handle);
    return scraped.find((post) => Composer.textsMatch(post.text, text)) || null;
  }

  async function publishPost() {
    if (state.posting) return;
    const text = currentText();
    if (!Composer.canSubmit(text, state.media.length > 0)) {
      toast("Write a post or attach media first", true);
      return;
    }

    state.posting = true;
    const postButton = root.querySelector('[data-action="post"]');
    postButton.disabled = true;
    postButton.textContent = "Posting…";

    try {
      if (currentPath() !== "/home" && currentPath() !== "/") {
        spaNavigate("/home");
      }

      const editable = await waitForNativeComposer();
      if (!editable) {
        throw new Error("missing-composer");
      }

      await Composer.insertText(editable, text);

      if (state.media.length) {
        const fileInput = await Composer.waitFor(() => Composer.findFileInput(document), 5000, 100);
        Composer.assignFiles(fileInput, state.media);
        await Composer.waitFor(() => {
          const button = Composer.findPostButton(document);
          return Composer.isButtonEnabled(button) ? button : null;
        }, 12000, 120);
      } else {
        await Composer.waitFor(() => {
          const current = Composer.readEditableText(Composer.findEditable(document));
          return Composer.textsMatch(current, text) ? true : null;
        }, 4000, 80).catch(() => null);
      }

      const button = await Composer.waitFor(() => {
        const candidate = Composer.findPostButton(document);
        return Composer.isButtonEnabled(candidate) ? candidate : null;
      }, 8000, 100);

      button.click();

      await Composer.waitFor(() => {
        const field = Composer.findEditable(document);
        const value = Composer.readEditableText(field);
        return !value || !Composer.textsMatch(value, text);
      }, 8000, 120).catch(() => null);

      await detectAndCacheHandle();
      const resolved = state.handle ? await resolvePostedStatus(text) : null;
      const recorded = resolved || {
        id: "local_" + Date.now().toString(36),
        text: text.trim() || "Media post",
        createdAt: Date.now(),
        statusId: null,
        url: state.handle ? "https://x.com/" + state.handle : null,
      };
      state.posts = Posts.upsertPost(state.posts, recorded);
      await persistPosts();
      refreshLists();

      if (state.activeDraftId) {
        draftStore.remove(state.activeDraftId);
        state.activeDraftId = null;
        await persistDrafts();
        refreshLists();
      }

      textarea().value = "";
      state.media = [];
      refreshComposer();
      toast("Posted");
    } catch (_err) {
      const loggedOut = !document.querySelector('[data-testid="AppTabBar_Profile_Link"]');
      toast(
        loggedOut
          ? "Sign in to X to post. X Writer uses your existing logged-in composer."
          : "Couldn't reach X's composer. Refresh the page and try again.",
        true
      );
    } finally {
      state.posting = false;
      postButton.textContent = "Post";
      refreshComposer();
    }
  }

  function openPost(postId) {
    const post = state.posts.find((item) => item.id === postId);
    if (!post) return;
    state.paused = false;
    if (post.url && /\/status\//.test(post.url)) {
      const path = post.url.replace(/^https?:\/\/[^/]+/, "");
      spaNavigate(path);
      return;
    }
    if (state.handle) {
      spaNavigate("/" + state.handle);
      toast("Open the post from your profile to check replies");
      return;
    }
    toast("Post link isn't available yet. Visit your profile to sync posts.", true);
  }

  function bindRootEvents() {
    root.addEventListener("click", async (event) => {
      const emojiButton = event.target.closest("[data-emoji]");
      if (emojiButton) {
        insertEmoji(emojiButton.dataset.emoji);
        root.querySelector('[data-role="emoji"]').classList.remove("is-open");
        return;
      }

      const deleteDraftBtn = event.target.closest('[data-action="delete-draft"]');
      if (deleteDraftBtn) {
        event.preventDefault();
        event.stopPropagation();
        await deleteDraft(deleteDraftBtn.dataset.draftId);
        return;
      }

      const draftItem = event.target.closest("[data-draft-id]");
      if (draftItem && draftItem.dataset.draftId) {
        await loadDraft(draftItem.dataset.draftId);
        return;
      }

      const postItem = event.target.closest("[data-post-id]");
      if (postItem) {
        openPost(postItem.dataset.postId);
        return;
      }

      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      switch (action) {
        case "collapse":
          state.collapsed = !state.collapsed;
          Overlay.setCollapsed(root, state.collapsed);
          storage.setCollapsed(state.collapsed);
          break;
        case "new-post":
          await goHomeAndCompose(true);
          break;
        case "profile":
          if (!state.handle) await detectAndCacheHandle();
          if (state.handle) {
            state.paused = false;
            spaNavigate("/" + state.handle);
          } else {
            toast("Couldn't detect your X handle yet. Open your profile once, then retry.", true);
          }
          break;
        case "replies":
          state.paused = false;
          spaNavigate("/notifications/mentions");
          break;
        case "messages":
          state.paused = false;
          spaNavigate("/messages");
          break;
        case "drafts": {
          const first = draftStore.list()[0];
          if (first) await loadDraft(first.id);
          else toast("No drafts yet");
          break;
        }
        case "media":
          root.querySelector('[data-role="file"]').click();
          break;
        case "emoji":
          root.querySelector('[data-role="emoji"]').classList.toggle("is-open");
          break;
        case "save-draft":
          await saveDraft();
          break;
        case "post":
          await publishPost();
          break;
        case "remove-media": {
          const index = Number(actionEl.dataset.index);
          state.media.splice(index, 1);
          refreshComposer();
          break;
        }
        case "pause":
          state.paused = true;
          await applyRoute();
          break;
        case "resume":
        case "back":
          state.paused = false;
          spaNavigate("/home");
          break;
        default:
          break;
      }
    });

    root.addEventListener("input", (event) => {
      if (event.target && event.target.matches('[data-role="textarea"]')) {
        refreshComposer();
      }
    });

    root.addEventListener("keydown", (event) => {
      if (!event.target || !event.target.matches('[data-role="textarea"]')) return;
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        publishPost();
      }
    });

    root.querySelector('[data-role="file"]').addEventListener("change", (event) => {
      const files = Array.from(event.target.files || []);
      state.media = state.media.concat(files).slice(0, 4);
      event.target.value = "";
      refreshComposer();
    });
  }

  function patchHistory() {
    const wrap = (method) => {
      const original = history[method];
      history[method] = function () {
        const result = original.apply(this, arguments);
        queueMicrotask(onMaybeRouteChange);
        return result;
      };
    };
    wrap("pushState");
    wrap("replaceState");
    window.addEventListener("popstate", onMaybeRouteChange);
  }

  function onMaybeRouteChange() {
    const href = location.href;
    if (href === lastHref) return;
    lastHref = href;
    applyRoute();
  }

  function startObservers() {
    const observer = new MutationObserver(() => {
      if (state.enabled && (!root || !document.documentElement.contains(root))) {
        root = null;
        ensureRoot();
        applyRoute();
      }
      onMaybeRouteChange();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    handlePoll = setInterval(() => {
      if (!state.enabled) return;
      onMaybeRouteChange();
      detectAndCacheHandle().then((handle) => {
        if (handle) applyRoute();
      });
      if (state.routeReason === "own-profile" || state.routeReason === "status") {
        syncPostsFromDom();
      }
    }, 1200);
  }

  async function boot() {
    const stored = await storage.getAll();
    state.enabled = stored.enabled;
    state.wallpaper = stored.wallpaper;
    state.handle = stored.handle;
    state.posts = stored.posts;
    state.collapsed = stored.collapsed;
    draftStore.replaceAll(stored.drafts);

    patchHistory();
    startObservers();

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.xwriter_enabled) {
        state.enabled = changes.xwriter_enabled.newValue !== false;
        if (!state.enabled) teardownVisuals();
        else applyRoute();
      }
      if (changes.xwriter_wallpaper) {
        state.wallpaper = changes.xwriter_wallpaper.newValue || null;
        if (root) Overlay.setWallpaper(root, state.wallpaper || defaultWallpaperUrl());
      }
      if (changes.xwriter_drafts && Array.isArray(changes.xwriter_drafts.newValue)) {
        draftStore.replaceAll(changes.xwriter_drafts.newValue);
        refreshLists();
      }
      if (changes.xwriter_posts && Array.isArray(changes.xwriter_posts.newValue)) {
        state.posts = changes.xwriter_posts.newValue;
        refreshLists();
      }
    });

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => applyRoute(), { once: true });
    }
    lastHref = location.href;
    await applyRoute();
  }

  boot();
})();
