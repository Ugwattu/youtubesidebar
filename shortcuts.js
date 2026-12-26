// Keyboard shortcuts for YouTube navigation.
//
// Design rules (so nothing collides with the browser or with YouTube):
//   * Plain keys only. Any event with Ctrl / Alt / Meta / Shift / AltGr is ignored,
//     so every browser shortcut (Ctrl+T, Alt+Left, Ctrl+Shift+..., F-keys) is untouched.
//   * Never fires while typing (inputs, textareas, contenteditable, search box).
//   * Uses keys YouTube and Firefox don't use. Not used: / and ' (Firefox quick find),
//     k j l f m c t i o w 0-9 , . < > arrows space (YouTube player keys). Seek (left/right),
//     volume (up/down) and mute (m) are therefore left to YouTube on purpose.
//   * Navigation is a two-step "leader" sequence: press G, then a letter.
//   * The whole feature can be switched off from the toolbar popup.
(function () {
  "use strict";
  if (window.__ystyleShortcuts) return;
  window.__ystyleShortcuts = true;

  var enabled = false; // stays off until the stored setting has been read
  var LEADER = "g";
  var LEADER_TIMEOUT_MS = 1500;
  var leaderActive = false;
  var leaderTimer = null;
  var hint = null;

  // second key -> [path, label]
  var NAV = {
    h: ["/", "Home"],
    s: ["/feed/subscriptions", "Subscriptions"],
    y: ["/feed/history", "History"],
    p: ["/feed/playlists", "Playlists"],
    w: ["/playlist?list=WL", "Watch later"],
    l: ["/playlist?list=LL", "Liked videos"],
    u: ["/feed/you", "You"],
    q: ["search", "Focus search"]
  };

  var MODIFIER_KEYS = ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "OS"];

  function hasModifier(e) {
    return (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.shiftKey ||
      (typeof e.getModifierState === "function" && e.getModifierState("AltGraph"))
    );
  }

  function isTyping(e) {
    var t = (typeof e.composedPath === "function" && e.composedPath()[0]) || e.target;
    if (!t || t.nodeType !== 1) return false;
    var tag = t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (t.isContentEditable) return true;
    return !!(
      t.closest &&
      t.closest(
        '[contenteditable=""],[contenteditable="true"],[role="textbox"],[role="combobox"],[role="searchbox"]'
      )
    );
  }

  function swallow(e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
  }

  // ---- on-screen hint -------------------------------------------------------
  function showHint() {
    if (!hint) {
      hint = document.createElement("div");
      hint.id = "ystyle-keyhint";
      var title = document.createElement("div");
      title.className = "ystyle-keyhint-title";
      title.textContent = "Go to… (Esc to cancel)";
      hint.appendChild(title);
      var grid = document.createElement("div");
      grid.className = "ystyle-keyhint-grid";
      Object.keys(NAV).forEach(function (k) {
        var item = document.createElement("span");
        var kbd = document.createElement("kbd");
        kbd.textContent = k.toUpperCase();
        item.appendChild(kbd);
        item.appendChild(document.createTextNode(" " + NAV[k][1]));
        grid.appendChild(item);
      });
      hint.appendChild(grid);
    }
    if (!hint.parentNode) (document.body || document.documentElement).appendChild(hint);
  }

  function hideHint() {
    if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
  }

  // ---- leader state ---------------------------------------------------------
  function startLeader() {
    leaderActive = true;
    showHint();
    clearTimeout(leaderTimer);
    leaderTimer = setTimeout(cancelLeader, LEADER_TIMEOUT_MS);
  }

  function cancelLeader() {
    leaderActive = false;
    clearTimeout(leaderTimer);
    leaderTimer = null;
    hideHint();
  }

  // ---- actions --------------------------------------------------------------
  function goTo(path) {
    // Prefer YouTube's own link so navigation stays in-app (no full reload).
    var link = null;
    try {
      link = document.querySelector('a[href="' + path + '"]');
    } catch (err) {
      link = null;
    }
    if (link) {
      link.click();
    } else {
      location.assign(path);
    }
  }

  function focusSearch() {
    var box =
      document.querySelector("ytd-searchbox input#search") ||
      document.querySelector('input[name="search_query"]');
    if (!box) return false;
    box.focus();
    if (typeof box.select === "function") box.select();
    return true;
  }

  function runNav(key) {
    var entry = NAV[key];
    if (!entry) return false;
    if (entry[0] === "search") return focusSearch();
    goTo(entry[0]);
    return true;
  }

  // Esc inside YouTube's search box leaves it, so the player keys work again.
  function isSearchBox(e) {
    var t = (typeof e.composedPath === "function" && e.composedPath()[0]) || e.target;
    return !!(t && t.nodeType === 1 && t.tagName === "INPUT" &&
      (t.id === "search" || t.name === "search_query"));
  }

  // ---- key handling ---------------------------------------------------------
  function onKeyDown(e) {
    if (!enabled) return;
    if (MODIFIER_KEYS.indexOf(e.key) !== -1) return;

    if (e.key === "Escape" && !hasModifier(e) && !e.isComposing && isSearchBox(e)) {
      var box = (typeof e.composedPath === "function" && e.composedPath()[0]) || e.target;
      // after YouTube has handled the key (it closes the suggestions), drop focus
      setTimeout(function () {
        if (box && typeof box.blur === "function") box.blur();
      }, 0);
      return;
    }

    var isScrollKey = !hasModifier(e) && (e.key === "d" || e.key === "u"); // holding the key keeps scrolling
    if (hasModifier(e) || e.isComposing || (e.repeat && !isScrollKey) || isTyping(e)) {
      if (leaderActive) cancelLeader();
      return;
    }

    var key = typeof e.key === "string" && e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (leaderActive) {
      if (key === "Escape") {
        swallow(e);
        cancelLeader();
        return;
      }
      cancelLeader();
      if (NAV[key]) {
        swallow(e); // keep YouTube from also treating e.g. "l" as "seek forward"
        runNav(key);
      }
      return; // unknown key: let it through untouched
    }

    if (key === LEADER) {
      swallow(e);
      startLeader();
      return;
    }

    if (key === "[" || key === "]") {
      var api = window.YS;
      if (api && api.cycleTab && api.cycleTab(key === "]" ? 1 : -1)) swallow(e);
      return;
    }

    if (key === "\\" || key === "r") {
      var loopBtn = document.getElementById("autoloopone");
      if (loopBtn) {
        swallow(e);
        loopBtn.click();
      }
      return;
    }

    var ys = window.YS;
    if (!ys) return;

    // A-B loop range: A = loop start at the current time, B = loop end, X = clear the range
    if (key === "a" || key === "b") {
      if (ys.loopMark && ys.loopMark(key)) swallow(e);
      return;
    }
    if (key === "x") {
      if (ys.loopClear && ys.loopClear()) swallow(e);
      return;
    }

    // open Comments tab and focus the comment input box
    if (key === "e") {
      if (ys.focusComment && ys.focusComment()) swallow(e);
      return;
    }

    // scroll the open sidebar tab (smooth or instant: popup setting)
    if (key === "d" || key === "u") {
      if (ys.scrollTab && ys.scrollTab(key === "d" ? 1 : -1)) swallow(e);
    }
  }

  window.addEventListener("keydown", onKeyDown, true);
  // Don't let the leader press leak to the page on key-up either.
  window.addEventListener("blur", cancelLeader);

  // ---- settings -------------------------------------------------------------
  function applyEnabled(value) {
    enabled = value !== false;
    if (!enabled) cancelLeader();
  }

  chrome.storage.local.get({ shortcuts_enabled: true }, function (r) {
    void chrome.runtime.lastError;
    applyEnabled(r && r.shortcuts_enabled);
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "local" && changes.shortcuts_enabled) {
      applyEnabled(changes.shortcuts_enabled.newValue);
    }
  });
})();
