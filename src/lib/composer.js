(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterComposer = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const MAX_CHARS = 280;
  const SELECTORS = {
    textarea: '[data-testid="tweetTextarea_0"]',
    editable: '[data-testid="tweetTextarea_0"][contenteditable="true"], [data-testid="tweetTextarea_0"] [contenteditable="true"], [data-testid="tweetTextarea_0"] div[role="textbox"]',
    fileInput: '[data-testid="fileInput"]',
    postInline: '[data-testid="tweetButtonInline"]',
    postModal: '[data-testid="tweetButton"]',
  };

  function graphemeLength(text) {
    return Array.from(String(text || "")).length;
  }

  function remainingChars(text, max) {
    const limit = typeof max === "number" ? max : MAX_CHARS;
    return limit - graphemeLength(text);
  }

  function normalizeComposerText(text) {
    return String(text || "")
      .replace(/\u00a0/g, " ")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n");
  }

  function canSubmit(text, hasMedia, max) {
    const normalized = normalizeComposerText(text).trim();
    const limit = typeof max === "number" ? max : MAX_CHARS;
    if (!normalized && !hasMedia) return false;
    return graphemeLength(text) <= limit;
  }

  function textsMatch(a, b) {
    const left = normalizeComposerText(a).replace(/\s+/g, " ").trim().toLowerCase();
    const right = normalizeComposerText(b).replace(/\s+/g, " ").trim().toLowerCase();
    if (!left || !right) return false;
    return left === right || left.includes(right) || right.includes(left);
  }

  function findEditable(root) {
    const scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || !scope.querySelector) return null;
    const direct = scope.querySelector(SELECTORS.editable);
    if (direct) return direct;
    const host = scope.querySelector(SELECTORS.textarea);
    if (!host) return null;
    if (host.getAttribute && host.getAttribute("contenteditable") === "true") return host;
    return host.querySelector('[contenteditable="true"], div[role="textbox"]') || host;
  }

  function findPostButton(root) {
    const scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || !scope.querySelector) return null;
    return (
      scope.querySelector(SELECTORS.postInline) ||
      scope.querySelector(SELECTORS.postModal)
    );
  }

  function findFileInput(root) {
    const scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || !scope.querySelector) return null;
    return scope.querySelector(SELECTORS.fileInput);
  }

  function isButtonEnabled(button) {
    if (!button) return false;
    if (button.disabled) return false;
    if (button.getAttribute && button.getAttribute("aria-disabled") === "true") return false;
    return true;
  }

  function readEditableText(editable) {
    if (!editable) return "";
    return normalizeComposerText(editable.innerText || editable.textContent || "");
  }

  function selectAll(editable) {
    const doc = editable.ownerDocument;
    const selection = doc.defaultView.getSelection();
    const range = doc.createRange();
    range.selectNodeContents(editable);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function dispatchInput(editable, text) {
    editable.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        cancelable: true,
        inputType: "insertText",
        data: text,
      })
    );
  }

  function pasteText(editable, text) {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData("text/plain", text);
    const event = new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: dataTransfer,
    });
    editable.dispatchEvent(event);
  }

  async function insertText(editable, text) {
    if (!editable) {
      throw new Error("Composer field is missing");
    }
    const value = normalizeComposerText(text);
    editable.focus();
    selectAll(editable);

    let inserted = false;
    try {
      pasteText(editable, value);
      inserted = textsMatch(readEditableText(editable), value) || readEditableText(editable).includes(value.slice(0, 12));
    } catch (_err) {
      inserted = false;
    }

    if (!inserted) {
      selectAll(editable);
      const doc = editable.ownerDocument;
      try {
        doc.execCommand("selectAll", false, null);
        inserted = doc.execCommand("insertText", false, value);
      } catch (_err) {
        inserted = false;
      }
    }

    if (!textsMatch(readEditableText(editable), value)) {
      editable.textContent = value;
      dispatchInput(editable, value);
    }

    dispatchInput(editable, value);
    return readEditableText(editable);
  }

  function assignFiles(fileInput, files) {
    if (!fileInput) throw new Error("X file input is missing");
    const transfer = new DataTransfer();
    Array.from(files || []).forEach((file) => transfer.items.add(file));
    fileInput.files = transfer.files;
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    fileInput.dispatchEvent(new Event("input", { bubbles: true }));
    return fileInput.files.length;
  }

  function waitFor(predicate, timeoutMs, intervalMs) {
    const timeout = timeoutMs || 8000;
    const interval = intervalMs || 80;
    const started = Date.now();
    return new Promise((resolve, reject) => {
      const tick = () => {
        try {
          const value = predicate();
          if (value) {
            resolve(value);
            return;
          }
        } catch (_err) {
          // Keep polling until timeout.
        }
        if (Date.now() - started >= timeout) {
          reject(new Error("Timed out waiting for X composer"));
          return;
        }
        setTimeout(tick, interval);
      };
      tick();
    });
  }

  return {
    MAX_CHARS,
    SELECTORS,
    graphemeLength,
    remainingChars,
    normalizeComposerText,
    canSubmit,
    textsMatch,
    findEditable,
    findPostButton,
    findFileInput,
    isButtonEnabled,
    readEditableText,
    insertText,
    assignFiles,
    waitFor,
  };
});
