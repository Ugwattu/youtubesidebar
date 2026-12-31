// YouTube Sidebar - content script
(function () {
  "use strict";
  if (window.__ystyleInit) return;
  window.__ystyleInit = true;

  // ------------------------------------------------------------------ settings
  var STYLE_TIGHT = 11;
  var STYLE_ORIG = 10;
  var BUTTON_STYLE_GOOGLE = "0";
  var BUTTON_STYLE_SIMPLE = "1";
  var TAB_STYLES = ["0", "1", "glass", "pill", "outline", "underline", "expanding", "stacked"];
  var DEFAULTS = {
    style: STYLE_TIGHT, // enabled out of the box
    default_tab: "2", // 0 info, 1 comments, 2 related
    menu_btn_style: "0",
    tab_color: "white", // selected tab: default theme color or red
    menu_gradient: true, // YouTube-style buttons get the same gradient overlay as YouTube's segmented buttons
    shortcuts_enabled: true,
    hide_shorts: false, // hide YouTube Shorts everywhere (button in the YouTube header + popup switch)
    cleartype: false, // opaque backdrop behind sidebar text so ClearType works (advanced setting)
    scroll_mode: "smooth", // keyboard tab scrolling: "smooth" or "normal" (instant)
    tab_display: "both", // tab buttons show "text", an "icon", or "both"
    tab_icons: $.extend({}, YSB_DEFAULT_ICONS) // chosen icon per tab: {meta_menu: "info-circle", ...} (see icons.js)
  };
  var DEFAULT_TAB_IDS = { "0": "meta_menu", "1": "comments_menu", "2": "recommend_menu" };
  var MENU_TITLES = { comments: "Comments", related: "Related", meta: "Info", chat: "Chat", list: "List" };
  var S = $.extend({}, DEFAULTS);

  function normalizeSettings() {
    S.style = Number(S.style) === STYLE_ORIG ? STYLE_ORIG : STYLE_TIGHT;
    S.default_tab = String(S.default_tab);
    if (!DEFAULT_TAB_IDS[S.default_tab]) S.default_tab = DEFAULTS.default_tab;
    S.menu_btn_style = TAB_STYLES.indexOf(String(S.menu_btn_style)) > -1 ? String(S.menu_btn_style) : "0";
    S.tab_color = S.tab_color === "red" ? "red" : "white";
    S.menu_gradient = S.menu_gradient !== false;
    S.shortcuts_enabled = S.shortcuts_enabled !== false;
    S.hide_shorts = S.hide_shorts === true;
    S.cleartype = S.cleartype === true;
    S.scroll_mode = S.scroll_mode === "normal" ? "normal" : "smooth";
    S.tab_display = S.tab_display === "text" || S.tab_display === "icon" ? S.tab_display : "both";
    S.tab_icons = YSB_NORMALIZE_ICONS(S.tab_icons);
  }

  function isEnabled() {
    return S.style === STYLE_TIGHT;
  }

  // Settings now live in extension storage (not the page's localStorage).
  // Old values are migrated once.
  function loadSettings(done) {
    chrome.storage.local.get(null, function (stored) {
      void chrome.runtime.lastError;
      stored = stored || {};
      if (!stored.migrated) {
        var legacy = {};
        try {
          var ls = window.localStorage;
          var st = ls.getItem("style");
          if (st === "10" || st === "11") legacy.style = Number(st);
          var dt = ls.getItem("default_tab");
          if (dt !== null && DEFAULT_TAB_IDS[dt]) legacy.default_tab = dt;
          var bs = ls.getItem("menu_btn_style");
          if (bs === "0" || bs === "1") legacy.menu_btn_style = bs;
        } catch (e) {
          /* storage blocked: nothing to migrate */
        }
        Object.keys(legacy).forEach(function (k) {
          if (stored[k] === undefined) stored[k] = legacy[k];
        });
        legacy.migrated = true;
        chrome.storage.local.set(legacy);
      }
      Object.keys(DEFAULTS).forEach(function (k) {
        if (stored[k] !== undefined) S[k] = stored[k];
      });
      normalizeSettings();
      done();
    });
  }

  // ------------------------------------------------------------------- state
  var movie_player = $();
  var mastheader = $();
  var commentsdiv = $();
  var sidebardiv = $();
  var recommendsdiv = $();
  var playlistdiv = $();
  var desdiv = null;
  var metadiv = null;
  var chatdiv = $();
  var columnPrimary = $();
  var columnSecondary = $();

  var menu = null;
  var tabs = []; // {menuid, div, mode, placeholder, mymenu, onShow}
  var built = false;
  var currentTab = null;
  var userPickedTab = false;
  var sidebarHeight = 600;
  var sidebarWidth = null;
  var attempts = 0;
  var retryTimer = null;
  var lastUrlKey = null;
  var commentsKickedFor = null;

  function getVideoId() {
    try {
      return new URLSearchParams(location.search).get("v") || undefined;
    } catch (e) {
      return undefined;
    }
  }

  function isWatchPage() {
    return location.pathname === "/watch" && !!getVideoId();
  }

  function tabById(menuid) {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].menuid === menuid) return tabs[i];
    return null;
  }

  // ----------------------------------------------------------------- anchors
  function initAnchors() {
    movie_player = $("#movie_player");
    sidebardiv = $("#related");
    mastheader = $("#masthead");
    commentsdiv = $("#comments");
    var columns = $("#columns").first();
    columnPrimary = columns.find("#primary").first();
    columnSecondary = columns.find("#secondary").first();
    playlistdiv = columns.find("#playlist");
    chatdiv = columnSecondary.find("#chat-container");
    var below = columnPrimary.find("#below");
    desdiv = below.find("#top-row").first();
    metadiv = below.find("#bottom-row").first();
    if (desdiv.length === 0 || metadiv.length === 0 || desdiv.text().trim().length < 10) {
      desdiv = null;
      metadiv = null;
    }
    recommendsdiv = $("<div id='watch7-sidebar-contents'></div>");
  }

  function anchorsReady() {
    return (
      movie_player.length > 0 &&
      commentsdiv.length > 0 &&
      sidebardiv.length > 0 &&
      columnSecondary.length > 0 &&
      columnPrimary.length > 0
    );
  }

  function inDom(jq) {
    return !!(jq && jq.length && document.documentElement.contains(jq[0]));
  }

  function isBuiltValid() {
    if (!(built && menu && inDom(menu) && inDom(sidebardiv) && inDom(commentsdiv))) return false;
    for (var i = 0; i < tabs.length; i++) if (!inDom(tabs[i].div)) return false; // YouTube re-rendered it
    return true;
  }

  // --------------------------------------------------------- page lock / unlock
  // Scrolling is only locked while a video page is shown (CSS: body.ystyle-active).
  // Any non-video page (home, search, channel...) gets normal scrolling back.
  function lockPage() {
    $("body").addClass("ystyle-active");
    $("#footer-container").css("display", "none");
    startAspectWatcher();
  }

  function releasePage() {
    var body = $("body");
    if (body.hasClass("ystyle-active") || body.hasClass("ystyle-tall-video")) {
      body.removeClass("ystyle-active ystyle-tall-video");
      $("#footer-container").css("display", "");
    }
    stopAspectWatcher();
    clearPlayerSize();
  }

  // ------------------------------------------------------------------ layout
  function computeSidebarHeight() {
    var h = window.innerHeight - 80;
    if (mastheader.length > 0 && columnSecondary.length > 0) {
      var pad = columnSecondary.innerHeight() - columnSecondary.height();
      h = window.innerHeight - mastheader.height() - 140 - pad;
    }
    return Math.max(200, h);
  }

  function applyHeights() {
    if (!built) return;
    sidebarHeight = computeSidebarHeight();
    var h = sidebarHeight + "px";
    sidebardiv.children(".ystyle_tab").css({ height: h, "overflow-y": "auto" });
    tabs.forEach(function (t) {
      if (t.mode === "dock-native") t.div.css({ height: h, "overflow-y": "hidden" });
      else if (t.mode !== "overlay") t.div.css({ height: h, "overflow-y": "auto" });
    });
    if (playlistdiv.length) playlistdiv.css("--ytd-watch-flexy-panel-max-height", h);
    layoutChat();
    layoutDocks();
  }

  function applySidebarWidth() {
    if (columnSecondary.length === 0) return;
    if (!sidebarWidth) sidebarWidth = Math.round(columnSecondary[0].getBoundingClientRect().width);
    if (!sidebarWidth) return;
    columnSecondary.css({
      width: sidebarWidth + "px",
      "min-width": sidebarWidth + "px",
      "max-width": sidebarWidth + "px"
    });
  }

  // --------------------------------------------------------------- chat overlay
  var CHAT_PROPS = [
    "position", "top", "left", "width", "height", "z-index", "background", "border",
    "box-shadow", "outline", "margin", "padding", "border-radius", "overflow", "display"
  ];
  var CHAT_INNER = "iframe, #chatframe, ytd-live-chat-frame, #framework-container";
  var CHAT_INNER_PROPS = ["width", "height", "margin", "padding", "display"];

  // Pins `div` over the sidebar area below the tab bar (used by the live chat and the Ask panel).
  function applyOverlay(div, chatInner) {
    var menuBottom = menu[0].getBoundingClientRect().bottom - columnSecondary[0].getBoundingClientRect().top;
    columnSecondary.css("position", "relative");
    div.each(function () {
      var s = this.style;
      s.setProperty("position", "absolute", "important");
      s.setProperty("top", Math.round(menuBottom) + 14 + "px", "important");
      s.setProperty("left", "5px", "important");
      s.setProperty("width", "calc(100% - 10px)", "important");
      s.setProperty("height", sidebarHeight - 10 + "px", "important");
      s.setProperty("z-index", "9999", "important");
      s.setProperty("background", "var(--yt-spec-base-background, var(--yt-spec-general-background, #0f0f0f))", "important");
      s.setProperty("border", "none", "important");
      s.setProperty("box-shadow", "none", "important");
      s.setProperty("outline", "none", "important");
      s.setProperty("margin", "0px", "important");
      s.setProperty("padding", "0px", "important");
      s.setProperty("display", "block", "important");
      s.setProperty("border-radius", "12px", "important");
      s.setProperty("overflow", "hidden", "important");
    });
    if (!chatInner) return;
    div.removeAttr("hidden").removeAttr("collapsed");
    div.find(CHAT_INNER).each(function () {
      CHAT_INNER_PROPS.forEach(function (p) {
        this.style.setProperty(p, p === "display" ? "block" : p === "width" || p === "height" ? "100%" : "0px", "important");
      }, this);
    });
  }

  function layoutChat() {
    var t = tabById("chat_menu");
    if (!t || currentTab !== "chat_menu" || !menu) return;
    applyOverlay(t.div, true);
  }

  function resetChat(div) {
    div.each(function () {
      CHAT_PROPS.forEach(function (p) {
        this.style.removeProperty(p);
      }, this);
    });
    div.find(CHAT_INNER).each(function () {
      CHAT_INNER_PROPS.forEach(function (p) {
        this.style.removeProperty(p);
      }, this);
    });
  }

  function autoExpandChat() {
    setTimeout(function () {
      var frame = $("ytd-live-chat-frame").first();
      if (frame.length === 0) return;
      var collapsed = frame.attr("collapsed") !== undefined || frame.hasClass("collapsed");
      var iframe = frame.find("iframe#chatframe, iframe").first();
      var iframeVisible = false;
      if (iframe.length > 0 && iframe.css("display") !== "none" && iframe.css("visibility") !== "hidden" &&
          iframe.attr("hidden") === undefined) {
        iframeVisible = iframe.width() > 50 && iframe.height() > 50;
      }
      var btn = frame.find("#show-hide-button button").first();
      var expanded = btn.attr("aria-expanded") === "true";
      if (!collapsed && (iframeVisible || expanded)) return; // already open: don't toggle it shut
      if (collapsed) frame.removeAttr("collapsed").removeClass("collapsed");
      if (btn.length > 0 && !expanded && typeof btn[0].click === "function") btn[0].click();
    }, 500);
  }

  function autoExpandPlaylist() {
    setTimeout(function () {
      var live = $("#columns #playlist, ytd-playlist-panel-renderer");
      if (live.length === 0) return;
      if (live.attr("collapsed") !== undefined || live.hasClass("collapsed")) {
        live.removeAttr("collapsed").removeClass("collapsed");
      }
      live.find("#playlist-action-menu ytd-toggle-button-renderer, button[aria-expanded='false'], #expand-button")
        .each(function () {
          if (typeof this.click === "function") this.click();
        });
    }, 350);
  }

  function autoExpandMeta() {
    // YouTube may still be laying the description out right after the tab is shown: retry a few times
    [50, 400, 1200].forEach(function (delay) {
      setTimeout(function () {
        if (currentTab !== "meta_menu") return;
        var t = tabById("meta_menu");
        if (t && isNativeDrawerTab(t) && t.panel) {
          var exp = t.panel.querySelector("ytd-text-inline-expander");
          if (exp && !exp.hasAttribute("is-expanded")) {
            var btn = exp.querySelector("tp-yt-paper-button#expand, #expand");
            if (btn && !btn.hidden && btn.offsetParent !== null && typeof btn.click === "function") {
              btn.click();
            }
          }
          return;
        }
        healMeta();
        if (!metadiv) return;
        var expand = metadiv.find("#expand, #expand-button, ytd-text-inline-expander[collapsed], #description-inline-expander[collapsed]");
        if (expand.length > 0) {
          expand.css("right", 0);
          expand.each(function () {
            if (typeof this.click === "function") this.click();
          });
        }
      }, delay);
    });
  }

  function kickComments() {
    var vid = getVideoId();
    var has = commentsdiv.find("ytd-comment-thread-renderer, ytd-comment-view-model, #comment").length > 0;
    if (has || commentsKickedFor === vid) return;
    commentsKickedFor = vid; // do the scroll nudge once per video, not on every click
    window.scrollTo(0, document.body.scrollHeight || document.documentElement.scrollHeight);
    setTimeout(function () {
      window.scrollTo(0, 0);
    }, 100);
  }

  // -------------------------------------------------------------------- tabs
  function visibleTabs() {
    return tabs.filter(function (t) {
      return t.mymenu.css("display") !== "none";
    });
  }

  // Same behaviour as the original: the previously focused tab goes Filled -> Tonal,
  // the new one Tonal -> Filled (applied in both button styles, as before).
  // YouTube's buttons also expose their state through aria-pressed.
  function setFocused(menuid) {
    menu.find(".focused")
      .removeClass("focused")
      .find(".menutxt")
      .removeClass("ytSpecButtonShapeNextFilled")
      .addClass("ytSpecButtonShapeNextTonal")
      .filter("button")
      .attr("aria-pressed", "false");
    var t = tabById(menuid);
    if (t) {
      t.mymenu
        .addClass("focused")
        .find(".menutxt")
        .removeClass("ytSpecButtonShapeNextTonal")
        .addClass("ytSpecButtonShapeNextFilled")
        .filter("button")
        .attr("aria-pressed", "true");
    }
  }

  function showOnly(menuid) {
    tabs.forEach(function (t) {
      var active = t.menuid === menuid;
      if (t.mode === "tab" || t.mode === "dock-native") {
        if (active) t.div.css("overflow-x", "hidden").show();
        else t.div.hide();
      } else if (t.mode === "swap") {
        if (active) {
          t.div.detach().appendTo(sidebardiv);
          t.div.css("display", "");
        } else {
          t.div.css("display", "none");
          if (t.placeholder && inDom(t.placeholder)) t.div.detach().insertAfter(t.placeholder);
        }
      } else if (t.mode === "overlay") {
        if (active) {
          currentTab = menuid;
          layoutChat();
        } else {
          resetChat(t.div);
          t.div.css("display", "none");
        }
      }
    });
    currentTab = menuid;
    setFocused(menuid);
    applyHeights();
  }

  function activateTab(menuid, byUser) {
    var t = tabById(menuid);
    if (!t) return;
    if (byUser) userPickedTab = true;
    if (!isTempTab(t)) {
      lastPermTab = menuid;
      dropTempTabs(true); // moving to a normal tab removes the temporary ones
    }
    showOnly(menuid);
    if (t.onShow) t.onShow();
    updateMenu();
  }

  // The gradient YouTube draws on its segmented buttons (like / dislike) is a separate overlay element,
  // <yt-light-shape>, with a "static rim light" and a "static wash light". Same markup here, so YouTube's
  // own stylesheet draws it; our CSS only positions it over the tab bar.
  function makeLightShape() {
    var shape = $(
      "<yt-light-shape aria-hidden='true' class='contribYtLightShapeHost ystyle-lightshape " +
        "contribYtLightShapeStaticRimLightTonal contribYtLightShapeStaticRimLight'>" +
        "<div class='contribYtLightShapeStaticWashLight contribYtLightShapeStaticWashLightTonal'></div>" +
        "</yt-light-shape>"
    );
    shape.css({
      "--yt-light-wash-opacity": "0",
      "--yt-light-wash-x": "0px",
      "--yt-light-wash-y": "0px",
      "--yt-light-wash-size": "0px"
    });
    return shape;
  }

  var TAB_ORDER = ["meta_menu", "comments_menu", "recommend_menu", "chat_menu", "list_menu"];

  // YouTube's own button markup (copied from its segmented like/dislike buttons, see
  // tests/fixtures/youtube-segmented-buttons.html): same element, same classes, same children,
  // so YouTube's stylesheet renders the tabs exactly like its own buttons.
  var YT_BUTTON_CLASSES =
    "ytSpecButtonShapeNextHost ytSpecButtonShapeNextTonal ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM " +
    // Keep the backdrop-filter experiment disabled: it can force grayscale text
    // antialiasing for inactive tabs in Firefox on Windows. No background is added.
    "ytSpecButtonShapeNextMainstageIconSize " +
    "ytSpecButtonShapeNextMainstagePadding";

  // Fills a tab's label element with text, an icon, or both (setting "tab_display").
  // Tabs without an icon (docked YouTube panels) always show their text.
  function renderLabel(el, menuid, title) {
    // Expanding and Stacked are defined by icon + name, so they ignore "tab_display"
    var mode = S.menu_btn_style === "expanding" || S.menu_btn_style === "stacked" ? "both" : S.tab_display;
    var icon = YSB_ICON_SVG(menuid, null, S.tab_icons[menuid]);
    if (!icon) mode = "text";
    el.addClass("ystyle-labelhost").toggleClass("ysb-hasicon", !!icon).empty();
    if (mode !== "text") el.append($(icon));
    if (mode !== "icon") el.append($("<span class='ystyle-tablabel'></span>").text(title));
    el.toggleClass("ystyle-iconly", mode === "icon");
    el.closest(".ys_menu").attr({ title: title, "aria-label": title });
  }

  // Re-draws every tab label in place (used when the setting changes, no rebuild needed).
  function relabelTabs() {
    tabs.forEach(function (t) {
      var host = t.mymenu.find(".ystyle-labelhost").first();
      if (host.length) renderLabel(host, t.menuid, t.title);
    });
  }

  function buildYouTubeButton(menuid, title) {
    var btn = $('<button type="button" tabindex="-1" aria-pressed="false"></button>');
    btn.addClass("nobr menutxt " + menuid + " " + YT_BUTTON_CLASSES);
    var text = $('<div class="ytSpecButtonShapeNextButtonTextContent ytSpecButtonShapeNextElevatedContent"></div>');
    text.attr("id", menuid);
    renderLabel(text, menuid, title);
    var feedback = $(
      '<yt-touch-feedback-shape aria-hidden="true" class="ytSpecTouchFeedbackShapeHost ytSpecTouchFeedbackShapeTouchResponse">' +
        '<div class="ytSpecTouchFeedbackShapeStroke"></div><div class="ytSpecTouchFeedbackShapeFill"></div>' +
        "</yt-touch-feedback-shape>"
    );
    btn.append(text, feedback);
    // keep keyboard focus on the player: otherwise Space would "click" the tab instead of pausing the video
    btn.on("mousedown", function (e) {
      e.preventDefault();
    });
    return btn;
  }

  // Button look, applied per tab so tabs that appear later (Info, Chat, List) match the others.
  function styleTabItem(mymenu, menuid, title) {
    if (S.menu_btn_style === BUTTON_STYLE_GOOGLE) {
      mymenu.find(".menutxt").replaceWith(buildYouTubeButton(menuid, title));
    } else {
      mymenu.addClass(S.menu_btn_style === BUTTON_STYLE_SIMPLE ? "btnstyle_a" : "ysb-seg");
      renderLabel(mymenu.find("span").first(), menuid, title);
    }
  }

  function tablizeDiv(cfg) {
    // cfg: div, placeholder, menuid, title, mode, onShow
    var thediv = cfg.div;
    if (cfg.placeholder) cfg.placeholder.insertBefore(thediv);
    if (cfg.mode === "tab" || cfg.mode === "dock-native") thediv.detach().appendTo(sidebardiv);
    thediv.hide();
    thediv.addClass("ystyle_tab");

    var mymenu = $(
      "<div class='ys_menu title nobr " + cfg.menuid + "'>" +
        "<div class='nobr menutxt ystyle-flex " + cfg.menuid + "'><span href='javascript:;' id='" + cfg.menuid + "'></span></div>" +
        "</div>"
    );
    styleTabItem(mymenu, cfg.menuid, cfg.title);
    mymenu.attr({ title: cfg.title, "aria-label": cfg.title });

    var entry = {
      menuid: cfg.menuid,
      title: cfg.title,
      div: thediv,
      mode: cfg.mode,
      placeholder: cfg.placeholder,
      mymenu: mymenu,
      onShow: cfg.onShow
    };
    // keep the fixed order (see TAB_ORDER) even when a tab is added late
    var myIndex = TAB_ORDER.indexOf(cfg.menuid);
    if (myIndex === -1) myIndex = 999; // temporary (docked panel) tabs go last
    var before = null;
    for (var i = 0; i < tabs.length; i++) {
      if (TAB_ORDER.indexOf(tabs[i].menuid) > myIndex) {
        before = i;
        break;
      }
    }
    if (before === null) {
      menu.append(mymenu);
      tabs.push(entry);
    } else {
      mymenu.insertBefore(tabs[before].mymenu);
      tabs.splice(before, 0, entry);
    }
    mymenu.on("click", function () {
      activateTab(cfg.menuid, true);
    });
  }

  // ---- tabs whose content YouTube renders late (slow start) -------------------------------
  function queryMeta() {
    var below = $("#columns").first().find("#primary").first().find("#below");
    var des = below.find("#top-row").first();
    var meta = below.find("#bottom-row").first();
    if (des.length === 0 || meta.length === 0 || des.text().trim().length < 10) return null;
    return { des: des, meta: meta };
  }

  function addMetaTab() {
    if (tabById("meta_menu")) return false;
    var drawer = findNativeDrawer("meta_menu");
    if (drawer) {
      var box = $("<div class='ystyle-dockbox ystyle-native-box'></div>");
      tablizeDiv({
        div: box,
        menuid: "meta_menu",
        title: MENU_TITLES.meta,
        mode: "dock-native",
        onShow: function () {
          layoutDocks();
          autoExpandMeta();
        }
      });
      var mt = tabById("meta_menu");
      mt.panel = drawer;
      mt.origVis = drawer.getAttribute("visibility");
      mt.origFs = drawer.hasAttribute("is-fullscreen");
      return true;
    }
    var found = queryMeta();
    if (!found) return false;
    desdiv = found.des;
    metadiv = found.meta;
    tablizeDiv({
      div: metadiv,
      placeholder: $("<div id='meta_holder_old'></div>"),
      menuid: "meta_menu",
      title: MENU_TITLES.meta,
      mode: "swap",
      onShow: autoExpandMeta
    });
    var extra = $("#columns #primary #below").find("div#contents.style-scope.ytd-rich-metadata-row-renderer");
    if (extra.length) metadiv.append(extra);
    return true;
  }

  function addChatTab() {
    if (tabById("chat_menu")) return false;
    var found = $("#columns #secondary #chat-container");
    if (found.length === 0) return false;
    chatdiv = found;
    tablizeDiv({
      div: chatdiv,
      placeholder: $("<div id='chat_holder_old'></div>"),
      menuid: "chat_menu",
      title: MENU_TITLES.chat,
      mode: "overlay",
      onShow: autoExpandChat
    });
    return true;
  }

  function addListTab() {
    if (tabById("list_menu")) return false;
    var found = $("#columns #playlist");
    if (found.length !== 1) return false;
    playlistdiv = found;
    tablizeDiv({
      div: playlistdiv,
      placeholder: $("<div id='playlist_holder_old'></div>"),
      menuid: "list_menu",
      title: MENU_TITLES.list,
      mode: "swap",
      onShow: autoExpandPlaylist
    });
    return true;
  }

  // ---- Info tab self-repair ---------------------------------------------------------
  // The Info tab holds YouTube's own #bottom-row node, moved out of the page. After a few video
  // changes YouTube can (a) re-stamp that block, leaving our tab holding an orphaned copy, or
  // (b) lay the description out while it is detached / hidden, so it keeps a height of 0 and
  // Show more / Show less cannot bring it back. Both are detected and fixed here.
  var metaForcedFor = null;

  function refreshMetaTab() {
    var t = tabById("meta_menu");
    if (!t) return false;
    var found = queryMeta();
    if (!found || found.meta[0] === t.div[0]) return false;
    // YouTube rendered a fresh description block: swap it in for the orphaned one.
    var oldDiv = t.div;
    var oldHolder = t.placeholder;
    var holder = $("<div id='meta_holder_old'></div>");
    holder.insertBefore(found.meta);
    found.meta.hide().addClass("ystyle_tab");
    desdiv = found.des;
    metadiv = found.meta;
    t.div = found.meta;
    t.placeholder = holder;
    var extra = $("#columns #primary #below").find("div#contents.style-scope.ytd-rich-metadata-row-renderer");
    if (extra.length) metadiv.append(extra);
    oldDiv.remove();
    if (oldHolder) oldHolder.remove();
    metaForcedFor = null;
    if (currentTab === "meta_menu") {
      showOnly("meta_menu");
      autoExpandMeta();
    }
    return true;
  }

  function healMeta() {
    if (!built) return;
    var t = tabById("meta_menu");
    if (t && isNativeDrawerTab(t)) return;
    refreshMetaTab();
    t = tabById("meta_menu");
    if (!t || currentTab !== "meta_menu") return;
    var exp = t.div.find("ytd-text-inline-expander").first();
    if (exp.length === 0) return;
    var vid = getVideoId();
    if (metaForcedFor === vid) return;
    var hasText = exp.text().trim().length > 20;
    var h = exp[0].offsetHeight;
    var tabVisible = t.div[0].offsetHeight > 0;
    if (tabVisible && hasText && h < 10) {
      metaForcedFor = vid;
      t.div.addClass("ystyle-meta-force"); // CSS drops the zero-height / line-clamp state
      nudgeResize(50);
    }
  }

  // ---- keep the layout in order -----------------------------------------------------
  // When a new video loads, YouTube re-inserts / re-shows its playlist and live-chat blocks, often
  // above our tab bar (so the bar ends up at the bottom). Put everything back where it belongs.
  var reconcileQueued = false;
  function reconcileLayout() {
    if (!built || !menu || !isEnabled() || !isWatchPage() || !inDom(menu)) return;
    var moved = false;
    var host = menu.parent();
    if (host.length && host.children().first()[0] !== menu[0]) {
      host.prepend(menu);
      moved = true;
    }
    var br = menu.next("#ystyle-menu-br");
    if (br.length === 0) {
      $("#ystyle-menu-br").remove();
      $("<br id='ystyle-menu-br'>").insertAfter(menu);
    } else if (br[0] !== menu[0].nextSibling) {
      br.insertAfter(menu);
    }
    var cur = tabById(currentTab);
    if (cur && cur.mode === "swap" && cur.div.parent()[0] !== sidebardiv[0]) {
      showOnly(currentTab); // the open playlist / info block was moved back by YouTube
      moved = true;
    }
    tabs.forEach(function (t) {
      if (t.menuid === currentTab || isTempTab(t) || t.mode === "tab" || t.mode === "dock-native") return;
      // inactive playlist / info / chat blocks that YouTube made visible again
      if (t.div.css("display") !== "none") {
        t.div.css("display", "none");
        moved = true;
      }
    });
    if (cur && cur.mode === "overlay") layoutChat();
    if (cur && isNativeDrawerTab(cur)) layoutDocks();
    if (moved) applyHeights();
  }

  function scheduleReconcile() {
    if (reconcileQueued) return;
    reconcileQueued = true;
    requestAnimationFrame(function () {
      reconcileQueued = false;
      reconcileLayout();
    });
  }

  var layoutObserver = null;
  var layoutObserved = null;
  function watchLayout() {
    var host = menu && menu.parent();
    if (!host || !host.length || layoutObserved === host[0]) return;
    if (layoutObserver) layoutObserver.disconnect();
    layoutObserved = host[0];
    layoutObserver = new MutationObserver(scheduleReconcile);
    layoutObserver.observe(host[0], { childList: true }); // direct children only: cheap
  }

  // ---- temporary tabs: YouTube's own panels, docked into the sidebar -------------------
  // Nothing is opened for you. When YOU open one of YouTube's panels (chapters / "In this video",
  // transcript, Ask ...), it is moved into the sidebar as a temporary tab, so it no longer pushes the
  // tab bar down. The tab goes away when the panel is closed (its X) or when you pick a normal tab.
  // The transcript's own search box is part of YouTube's panel, so it comes along.
  function secToTs(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  var PANEL_SEL = "ytd-watch-flexy ytd-engagement-panel-section-list-renderer";
  var PANEL_OPEN = "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED";
  var PANEL_HIDDEN = "ENGAGEMENT_PANEL_VISIBILITY_HIDDEN";
  var NATIVE_DRAWER_IDS = {
    meta_menu: "engagement-panel-structured-description",
    comments_menu: "engagement-panel-comments-section"
  };
  var DOCK_PROPS = [
    "position", "top", "left", "width", "height", "max-height", "z-index", "margin", "display", "flex-direction",
    "overflow", "border-radius"
  ];
  var lastPermTab = null;

  function isNativeDrawerTab(t) {
    return !!(t && t.mode === "dock-native");
  }

  function isTempTab(t) {
    return !!(t && t.panel && t.mode !== "dock-native");
  }

  function findNativeDrawer(menuid) {
    var targetId = NATIVE_DRAWER_IDS[menuid];
    if (!targetId) return null;
    var fs = document.querySelector('#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[target-id="' + targetId + '"]');
    if (fs) return fs;
    return document.querySelector('ytd-watch-flexy ytd-engagement-panel-section-list-renderer[target-id="' + targetId + '"]');
  }

  function releaseNativeDrawers() {
    tabs.forEach(function (t) {
      if (!isNativeDrawerTab(t) || !t.panel) return;
      DOCK_PROPS.forEach(function (prop) { t.panel.style.removeProperty(prop); });
      t.panel.classList.remove("ystyle-dock", "ystyle-dock-off");
    });
  }

  function restoreNativeDrawer(t) {
    if (!isNativeDrawerTab(t) || !t.panel) return;
    var p = t.panel;
    DOCK_PROPS.forEach(function (prop) { p.style.removeProperty(prop); });
    p.classList.remove("ystyle-dock", "ystyle-dock-off");
    if (t.origVis !== undefined && t.origVis !== null) p.setAttribute("visibility", t.origVis);
    else p.removeAttribute("visibility");
    if (t.origFs) p.setAttribute("is-fullscreen", "");
    else p.removeAttribute("is-fullscreen");
  }

  function upgradeToNativeDrawer(menuid) {
    if (!built || !isEnabled() || !isWatchPage()) return false;
    var t = tabById(menuid);
    if (!t || isNativeDrawerTab(t)) return false;
    var drawer = findNativeDrawer(menuid);
    if (!drawer) return false;
    // Restore the fallback element back to its normal page position (CSS hides it while active).
    if (menuid === "comments_menu") {
      if ($("#comments_holder_old").length) {
        $("#comments_holder_old").replaceWith(commentsdiv);
      }
      commentsdiv.addClass("ytd-watch").removeClass("ystyle_tab")
        .css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });
    } else if (menuid === "meta_menu") {
      if ($("#meta_holder_old").length) {
        $("#meta_holder_old").replaceWith(t.div);
      }
      t.div.removeClass("ystyle_tab ystyle-meta-force")
        .css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });
    }
    var box = $("<div class='ystyle-dockbox ystyle-native-box ystyle_tab'></div>").hide().appendTo(sidebardiv);
    t.div = box;
    t.placeholder = null;
    t.mode = "dock-native";
    t.panel = drawer;
    t.origVis = drawer.getAttribute("visibility");
    t.origFs = drawer.hasAttribute("is-fullscreen");
    t.onShow = menuid === "meta_menu"
      ? function () { layoutDocks(); autoExpandMeta(); }
      : layoutDocks;
    if (currentTab === menuid) {
      showOnly(menuid);
      if (t.onShow) t.onShow();
    } else {
      applyHeights();
    }
    return true;
  }

  function panelTitle(p) {
    var id = p.getAttribute("target-id") || "";
    var head = $(p).find("#header #title-text, #header #title, #title-text").first().text().replace(/\s+/g, " ").trim();
    var probe = head + " " + id;
    if (/^ask\b/i.test(head) || /\b(ask|gemini|genai)\b/i.test(id)) return "Ask";
    if (/transcript/i.test(probe)) return "Transcript";
    if (/in this video|chapters|macro-markers/i.test(probe)) return "Chapters";
    if (head) return head.length > 12 ? head.slice(0, 11) + "\u2026" : head;
    return "Panel";
  }

  function panelClose(p) {
    if (p.getAttribute("visibility") !== PANEL_OPEN) return;
    var btn = p.querySelector("#visibility-button button, button[aria-label='Close']");
    if (btn) btn.click();
  }

  function layoutDocks() {
    if (isFullscreen()) {
      releaseNativeDrawers();
      return;
    }
    tabs.forEach(function (t) {
      if (!t.panel) return;
      if (isNativeDrawerTab(t) && !document.documentElement.contains(t.panel)) {
        var fresh = findNativeDrawer(t.menuid);
        if (fresh) {
          t.panel = fresh;
          t.origVis = fresh.getAttribute("visibility");
          t.origFs = fresh.hasAttribute("is-fullscreen");
        }
      }
      var p = t.panel;
      if (t.menuid !== currentTab) {
        DOCK_PROPS.forEach(function (prop) { p.style.removeProperty(prop); });
        p.classList.remove("ystyle-dock");
        p.classList.add("ystyle-dock-off");
        if (isNativeDrawerTab(t) && p.getAttribute("visibility") === PANEL_OPEN) {
          p.setAttribute("visibility", PANEL_HIDDEN);
        }
        return;
      }
      if (isNativeDrawerTab(t)) {
        p.setAttribute("is-fullscreen", "");
        if (p.getAttribute("visibility") !== PANEL_OPEN) {
          p.setAttribute("visibility", PANEL_OPEN);
        }
      }
      p.classList.remove("ystyle-dock-off");
      p.classList.add("ystyle-dock");
      var r = t.div[0].getBoundingClientRect();
      var s = p.style;
      s.setProperty("position", "fixed", "important");
      s.setProperty("top", r.top + "px", "important");
      s.setProperty("left", r.left + "px", "important");
      s.setProperty("width", r.width + "px", "important");
      s.setProperty("height", sidebarHeight + "px", "important");
      s.setProperty("max-height", sidebarHeight + "px", "important");
      s.setProperty("z-index", "9999", "important");
      s.setProperty("margin", "0", "important");
      s.setProperty("display", "flex", "important");
      s.setProperty("flex-direction", "column", "important");
      s.setProperty("overflow", "hidden", "important");
      s.setProperty("border-radius", "12px", "important");
    });
  }

  function undockPanel(p) {
    DOCK_PROPS.forEach(function (prop) { p.style.removeProperty(prop); });
    p.classList.remove("ystyle-dock", "ystyle-dock-off");
  }

  // Remove temporary tabs. closeNative: also close YouTube's panel (the user moved on).
  function dropTempTabs(closeNative) {
    var gone = tabs.filter(isTempTab);
    if (gone.length === 0) return false;
    tabs = tabs.filter(function (t) { return !isTempTab(t); });
    gone.forEach(function (t) {
      undockPanel(t.panel);
      if (closeNative) panelClose(t.panel);
      t.mymenu.remove();
      t.div.remove();
      if (currentTab === t.menuid) currentTab = null;
    });
    return true;
  }

  function removeTempTab(t) {
    var wasCurrent = currentTab === t.menuid;
    tabs = tabs.filter(function (x) { return x !== t; });
    undockPanel(t.panel);
    t.mymenu.remove();
    t.div.remove();
    if (wasCurrent) {
      currentTab = null;
      var back = tabById(lastPermTab) || tabById("recommend_menu") || tabs[0];
      if (back) activateTab(back.menuid);
    } else {
      updateMenu();
    }
  }

  function dockPanel(p) {
    var id = (p.getAttribute("target-id") || "panel").replace(/[^a-z0-9_-]/gi, "_");
    var menuid = "panel_" + id;
    if (tabById(menuid)) return;
    var div = $("<div class='ystyle_temp ystyle-dockbox'></div>");
    tablizeDiv({
      div: div,
      menuid: menuid,
      title: panelTitle(p),
      mode: "tab",
      onShow: layoutDocks
    });
    var t = tabById(menuid);
    t.panel = p;
    p.classList.add("ystyle-dock");
    activateTab(menuid, true);
  }

  function syncPanels() {
    if (!built || !isEnabled() || !isWatchPage()) return;
    var changed = false;
    changed = upgradeToNativeDrawer("comments_menu") || changed;
    changed = upgradeToNativeDrawer("meta_menu") || changed;
    // panels that were closed (YouTube's X) or removed
    tabs.filter(isTempTab).forEach(function (t) {
      if (!document.documentElement.contains(t.panel) || t.panel.getAttribute("visibility") !== PANEL_OPEN) {
        removeTempTab(t);
        changed = true;
      }
    });
    // panels the user just opened
    $(PANEL_SEL + '[visibility="' + PANEL_OPEN + '"]').each(function () {
      var tid = this.getAttribute("target-id") || "";
      if (/comments/i.test(tid)) return; // comments have their own tab
      if (tid === NATIVE_DRAWER_IDS.meta_menu && isNativeDrawerTab(tabById("meta_menu"))) return;
      var docked = tabs.some(function (t) { return t.panel === this; }, this);
      if (!docked) {
        dockPanel(this);
        changed = true;
      }
    });
    if (changed) applyHeights();
  }

  var panelSyncQueued = false;
  function scheduleSyncPanels() {
    if (panelSyncQueued) return;
    panelSyncQueued = true;
    requestAnimationFrame(function () {
      panelSyncQueued = false;
      syncPanels();
    });
  }

  var panelObserver = null;
  function watchPanels() {
    if (panelObserver) return;
    var flexy = document.querySelector("ytd-watch-flexy");
    if (!flexy) return;
    panelObserver = new MutationObserver(scheduleSyncPanels);
    panelObserver.observe(flexy, { subtree: true, attributes: true, attributeFilter: ["visibility"] });
    setInterval(scheduleSyncPanels, 700); // also catches panels that are inserted already open
  }

  function ensureLateTabs() {
    if (!built || !isEnabled() || !isWatchPage() || !menu) return;
    var added = addMetaTab();
    added = upgradeToNativeDrawer("comments_menu") || added;
    added = upgradeToNativeDrawer("meta_menu") || added;
    added = addChatTab() || added;
    added = addListTab() || added;
    if (currentTab === "meta_menu") healMeta();
    if (added) {
      applyHeights();
      updateMenu(); // also switches to the default tab once it exists (e.g. Info)
    }
  }

  var lateTabsTimer = null;
  var lateTabsTicks = 0;

  // Polls (cheaply) for ~2 minutes after a video opens, so a slow cold start can't leave tabs missing.
  function startLateTabsPoll(reset) {
    if (reset) lateTabsTicks = 0;
    if (lateTabsTimer) return;
    lateTabsTimer = setInterval(function () {
      lateTabsTicks++;
      if (!built || !isEnabled() || !isWatchPage() || lateTabsTicks > 120) {
        stopLateTabsPoll();
        return;
      }
      ensureLateTabs();
    }, 1000);
  }

  function stopLateTabsPoll() {
    if (lateTabsTimer) clearInterval(lateTabsTimer);
    lateTabsTimer = null;
  }

  function updateMenu() {
    if (!built || !menu) return;
    var chat = tabById("chat_menu");
    if (chat) chat.mymenu.css("display", chatdiv.children().length > 1 ? "" : "none");
    var list = tabById("list_menu");
    if (list) list.mymenu.css("display", playlistdiv.find("#items").children().length > 0 ? "" : "none");

    // Never leave the user on a tab that just disappeared.
    var cur = tabById(currentTab);
    if (cur && cur.mymenu.css("display") === "none") {
      activateTab("recommend_menu");
      return;
    }
    // Honour the default tab once it becomes available (e.g. playlist loads late).
    if (!userPickedTab) {
      var want = tabById(DEFAULT_TAB_IDS[S.default_tab]);
      if (want && want.menuid !== currentTab && want.mymenu.css("display") !== "none") {
        activateTab(want.menuid);
        return;
      }
    }

    menu.toggleClass("ystyle-many", visibleTabs().length > 5);
    if (S.menu_btn_style === BUTTON_STYLE_GOOGLE) {
      var vis = visibleTabs();
      var txts = menu.find(".menutxt");
      txts.removeClass("ytSpecButtonShapeNextSegmentedStart ytSpecButtonShapeNextSegmentedEnd").css({
        "border-top-left-radius": "", "border-bottom-left-radius": "",
        "border-top-right-radius": "", "border-bottom-right-radius": ""
      });
      vis.forEach(function (t, i) {
        var txt = t.mymenu.find(".menutxt");
        txt.addClass(i === vis.length - 1 ? "ytSpecButtonShapeNextSegmentedEnd" : "ytSpecButtonShapeNextSegmentedStart");
        if (i > 0) txt.css({ "border-top-left-radius": "0", "border-bottom-left-radius": "0" });
      });
    }
  }

  // ------------------------------------------------------- build / teardown
  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(function () {
      retryTimer = null;
      tightStyle();
    }, 1000);
  }

  function discardBuild() {
    stopLateTabsPoll();
    $("#youtubestyle_menu_bar").remove();
    $("#comments_holder_old, #meta_holder_old, #playlist_holder_old, #chat_holder_old").remove();
    dropTempTabs(false);
    releaseNativeDrawers();
    $(".ystyle-native-box").remove();
    $(".ystyle_temp").remove();
    $("#ystyle-menu-br").remove();
    metaForcedFor = null;
    tabs = [];
    built = false;
    menu = null;
    currentTab = null;
  }

  function tightStyle() {
    if (!isEnabled()) return;
    if (!isWatchPage()) {
      releasePage(); // scrolling works normally on non-video pages
      return;
    }
    lockPage();

    if ($("#youtubestyle_menu_bar").length > 0) {
      if (isBuiltValid()) {
        applySidebarWidth();
        applyHeights();
        return;
      }
      discardBuild(); // YouTube replaced our nodes: rebuild instead of using stale refs
    }

    initAnchors();
    if (!anchorsReady()) {
      // a cold browser start can take a long time to render the watch page: keep trying for a minute
      if (attempts < 60) {
        attempts++;
        scheduleRetry();
      }
      return;
    }
    attempts = 0;
    build();
  }

  function build() {
    sidebardiv.children().each(function () {
      $(this).detach().appendTo(recommendsdiv);
    });
    recommendsdiv.appendTo(sidebardiv);
    if (playlistdiv.length) playlistdiv.hide();

    menu = $('<div id="youtubestyle_menu_bar" class="ystyle-menu ystyle-theme-a000 title style-cope yt-simple-endpoint ystyle-flex"></div>');
    // above everything in the column, so YouTube panels / shelves can never push the bar down
    var barHost = columnSecondary.find("#secondary-inner").first();
    if (barHost.length === 0) barHost = columnSecondary;
    barHost.prepend(menu);
    menu.addClass("ysb-bar").attr({ "data-ys-style": S.menu_btn_style, "data-ys-color": S.tab_color });
    menu.toggleClass("ysb-track", S.menu_btn_style !== BUTTON_STYLE_GOOGLE && S.menu_btn_style !== BUTTON_STYLE_SIMPLE);
    $("<br id='ystyle-menu-br'>").insertAfter(menu);
    if (S.menu_btn_style === BUTTON_STYLE_GOOGLE && S.menu_gradient) menu.append(makeLightShape());
    tabs = [];
    built = true;
    userPickedTab = false;

    addMetaTab();

    var commentsDrawer = findNativeDrawer("comments_menu");
    if (commentsDrawer) {
      tablizeDiv({
        div: $("<div class='ystyle-dockbox ystyle-native-box'></div>"),
        menuid: "comments_menu",
        title: MENU_TITLES.comments,
        mode: "dock-native",
        onShow: layoutDocks
      });
      var ct = tabById("comments_menu");
      ct.panel = commentsDrawer;
      ct.origVis = commentsDrawer.getAttribute("visibility");
      ct.origFs = commentsDrawer.hasAttribute("is-fullscreen");
    } else {
      tablizeDiv({
        div: commentsdiv,
        placeholder: $("<div id='comments_holder_old'></div>"),
        menuid: "comments_menu",
        title: MENU_TITLES.comments,
        mode: "tab",
        onShow: kickComments
      });
      commentsdiv.removeClass("ytd-watch");
    }

    tablizeDiv({
      div: recommendsdiv,
      menuid: "recommend_menu",
      title: MENU_TITLES.related,
      mode: "tab"
    });

    addChatTab();
    addListTab();

    applySidebarWidth();
    sidebarHeight = computeSidebarHeight();

    // initial tab: stored default, falling back to Related when unavailable
    var wantId = DEFAULT_TAB_IDS[S.default_tab];
    updateMenu(); // may already have activated the default tab
    if (!currentTab) {
      var want = tabById(wantId);
      if (!want || want.mymenu.css("display") === "none") wantId = "recommend_menu";
      activateTab(wantId);
    }

    // Info / Chat / List may not exist yet on a slow start: add them as soon as they do
    startLateTabsPoll(true);
    setTimeout(updateMenu, 1500);
    setTimeout(updateMenu, 4000);
    nudgeResize(600); // the column widths changed: let YouTube re-fit the player
    watchLayout();
  }

  function recover() {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    attempts = 0;
    releasePage();
    if (columnSecondary.length) {
      columnSecondary.css({ width: "", "min-width": "", "max-width": "", position: "" });
    }
    sidebarWidth = null;

    if (!built || $("#youtubestyle_menu_bar").length === 0) {
      discardBuild();
      return;
    }

    var chat = tabById("chat_menu");
    if (chat) {
      resetChat(chat.div);
      chat.div.css("display", "");
      chat.div.removeClass("ystyle_tab");
    }
    $("#chat_holder_old").remove();

    var ct = tabById("comments_menu");
    if (isNativeDrawerTab(ct)) {
      restoreNativeDrawer(ct);
    } else if ($("#comments_holder_old").length) {
      $("#comments_holder_old").replaceWith(commentsdiv);
      commentsdiv.addClass("ytd-watch").removeClass("ystyle_tab")
        .css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });
    }

    var meta = tabById("meta_menu");
    if (meta) {
      if (isNativeDrawerTab(meta)) {
        restoreNativeDrawer(meta);
      } else if ($("#meta_holder_old").length) {
        $("#meta_holder_old").replaceWith(meta.div);
        meta.div.removeClass("ystyle_tab").css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });
      }
    }
    var list = tabById("list_menu");
    if (list) {
      $("#playlist_holder_old").replaceWith(list.div);
      list.div.removeClass("ystyle_tab").css({
        display: "", height: "", "overflow-y": "", "overflow-x": "", "--ytd-watch-flexy-panel-max-height": ""
      });
    }

    // put YouTube's own related items back
    var kids = recommendsdiv.children().detach();
    sidebardiv.children().detach();
    sidebardiv.append(kids);
    sidebardiv.css({ height: "", "overflow-y": "" });

    discardBuild();
  }

  // ------------------------------------------------------- tall-video sizing
  // YouTube owns the inline width/height of the player and the <video> element. We only ever
  // touch styles that we set ourselves (tall videos), we remember what was there before, and we
  // put exactly that back. Blindly clearing those properties used to collapse the video (audio
  // but no picture) after fullscreen or after visiting another page.
  var aspectTimer = null;
  var aspectResizeTimer = null;
  var nudgeTimer = null;
  var lastTall = null;
  var sizeBackup = new Map(); // element -> { property: [value, priority] }
  var SIZE_LAYERS = [
    "#player-container-outer", "#player-container-inner", "#player-container", "#player-theater-container",
    "ytd-player", "ytd-player #container", "#movie_player"
  ];

  function getVideo() {
    return $("#movie_player video.html5-main-video")[0] || $("#movie_player video")[0] || null;
  }

  function isFullscreen() {
    var flexy = document.querySelector("ytd-watch-flexy");
    return !!(document.fullscreenElement || (flexy && flexy.hasAttribute("fullscreen")));
  }

  function rememberAndSet(el, prop, value) {
    var rec = sizeBackup.get(el);
    if (!rec) {
      rec = {};
      sizeBackup.set(el, rec);
    }
    if (!(prop in rec)) rec[prop] = [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)];
    el.style.setProperty(prop, value, "important");
  }

  // Ask YouTube to recompute its own layout (it listens for window resize).
  function nudgeResize(delay) {
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(function () {
      if (!isFullscreen()) window.dispatchEvent(new Event("resize"));
    }, delay || 50);
  }

  var BELOW_PLAYER_SPACE = 200; // header + video title + channel and Like/Share row, in px

  function maxPlayerHeight(tall) {
    var room = Math.max(240, window.innerHeight - BELOW_PLAYER_SPACE);
    return tall ? Math.min(room, Math.floor(window.innerHeight * 0.75)) : room;
  }

  // YouTube keeps hidden pages (Home, Search) in the document, and they have their own #primary
  // and player containers. Always look inside the watch page, or we can measure a width of 0.
  function primaryWidth(flexy) {
    var primary = flexy.querySelector("#columns #primary");
    return primary ? primary.clientWidth : window.innerWidth;
  }

  function enforcePlayerSize(flexy, ratio, tall) {
    var maxH = maxPlayerHeight(tall);
    var availW = primaryWidth(flexy);
    var w = Math.min(Math.floor(maxH * ratio), availW);
    var h = Math.floor(w / ratio);
    SIZE_LAYERS.forEach(function (sel) {
      var el = flexy.querySelector(sel);
      if (!el) return;
      rememberAndSet(el, "width", w + "px");
      rememberAndSet(el, "height", h + "px");
      rememberAndSet(el, "max-width", w + "px");
      rememberAndSet(el, "max-height", h + "px");
      rememberAndSet(el, "margin-left", "auto");
      rememberAndSet(el, "margin-right", "auto");
    });
    var vid = getVideo();
    if (vid) {
      rememberAndSet(vid, "width", w + "px");
      rememberAndSet(vid, "height", h + "px");
      rememberAndSet(vid, "object-fit", "contain");
    }
  }

  // Restores only what enforcePlayerSize changed. Does nothing (and never nudges) otherwise.
  function clearPlayerSize(skipNudge) {
    lastTall = null;
    if (sizeBackup.size === 0) return false;
    sizeBackup.forEach(function (rec, el) {
      Object.keys(rec).forEach(function (prop) {
        var before = rec[prop];
        if (before[0]) el.style.setProperty(prop, before[0], before[1]);
        else el.style.removeProperty(prop);
      });
    });
    sizeBackup.clear();
    if (!skipNudge) nudgeResize(50);
    return true;
  }

  function applyAspect(isResizeEvent) {
    if (!document.body.classList.contains("ystyle-active")) return;
    var flexy = document.querySelector("ytd-watch-flexy");
    var vid = getVideo();
    var box = document.querySelector("#movie_player");
    if (!flexy || !box) return;
    // Use the video's own shape; if the browser does not report it, use the player's shape.
    var ratio = vid && vid.videoWidth && vid.videoHeight ? vid.videoWidth / vid.videoHeight
      : box.clientHeight ? box.clientWidth / box.clientHeight : 0;
    if (!ratio) return;
    // 4:3 and narrower are clamped to 75% of the window height because the page can't scroll.
    // Any other video is shrunk only if it would push the title and buttons off the screen.
    var tall = ratio <= 1.4;
    var availW = primaryWidth(flexy);
    if (availW <= 0) return; // not laid out yet: never size the player to 0, try again next tick
    var tooHigh = availW / ratio > maxPlayerHeight(false);
    var limit = !isFullscreen() && !flexy.hasAttribute("theater") && (tall || tooHigh);
    $("body").toggleClass("ystyle-tall-video", tall && limit);
    if (limit) {
      var before = box.style.width;
      lastTall = true;
      enforcePlayerSize(flexy, ratio, tall);
      if (box.style.width !== before) nudgeResize(50); // let YouTube re-fit its controls
    } else if (lastTall !== false) {
      clearPlayerSize(isResizeEvent);
      lastTall = false;
    }
  }

  function startAspectWatcher() {
    if (aspectTimer) return;
    aspectTimer = setInterval(function () { applyAspect(false); }, 2000);
  }

  function stopAspectWatcher() {
    if (aspectTimer) clearInterval(aspectTimer);
    aspectTimer = null;
    clearTimeout(aspectResizeTimer);
  }

  // Listeners are bound once; each one checks that the sidebar is currently active.
  // ---- Info tab: keep the text selection when right-clicking it ---------------------
  // Right-clicking makes the description text get redrawn (old text nodes removed, new ones added),
  // which drops the selection. Remember it as character positions inside the Info block, which
  // survive the redraw, and select the same characters again.
  function keepInfoSelection() {
    var saved = null;
    var observer = null;
    var timer = null;

    function forget() {
      saved = null;
      if (observer) observer.disconnect();
      observer = null;
      clearTimeout(timer);
    }
    function offsetOf(root, node, at) {
      var r = document.createRange();
      r.setStart(root, 0);
      r.setEnd(node, at);
      return r.toString().length;
    }
    function pointAt(root, offset, isEnd) {
      var walker = document.createTreeWalker(root, 4 /* text nodes */);
      var node;
      while ((node = walker.nextNode())) {
        if (offset < node.length || (isEnd && offset === node.length)) return [node, offset];
        offset -= node.length;
      }
      return null;
    }
    function restore() {
      if (!saved) return;
      var sel = window.getSelection();
      if (!sel.isCollapsed) return;
      // only reselect if the same text is still at the same place
      if (saved.root.textContent.slice(saved.from, saved.to) !== saved.text) return;
      var a = pointAt(saved.root, saved.from, false);
      var b = pointAt(saved.root, saved.to, true);
      if (a && b) sel.setBaseAndExtent(a[0], a[1], b[0], b[1]);
    }
    window.addEventListener("pointerdown", function (e) {
      if (e.button !== 2) forget(); // a normal click: let the selection change as usual
    }, true);
    window.addEventListener("contextmenu", function (e) {
      forget();
      var root = metadiv && metadiv[0];
      var sel = window.getSelection();
      if (!root || currentTab !== "meta_menu" || !root.contains(e.target) || !sel.rangeCount || sel.isCollapsed) return;
      var r = sel.getRangeAt(0);
      if (!root.contains(r.commonAncestorContainer)) return;
      var from = offsetOf(root, r.startContainer, r.startOffset);
      var to = offsetOf(root, r.endContainer, r.endOffset);
      saved = { root: root, from: from, to: to, text: root.textContent.slice(from, to) };
      observer = new MutationObserver(restore); // runs right after the redraw
      observer.observe(root, { subtree: true, childList: true, characterData: true });
      timer = setTimeout(forget, 2000);
    }, true);
  }

  function bindGlobalHandlers() {
    keepInfoSelection();
    $(window).on("resize.ystyle", function () {
      if (!isEnabled() || !document.body.classList.contains("ystyle-active")) return;
      clearTimeout(aspectResizeTimer);
      aspectResizeTimer = setTimeout(function () {
        if (!isFullscreen()) applyHeights();
        applyAspect(true);
      }, 150);
    });
    $(document).on("fullscreenchange.ystyle webkitfullscreenchange.ystyle mozfullscreenchange.ystyle", function () {
      if (!isEnabled() || !document.body.classList.contains("ystyle-active")) return;
      setTimeout(function () {
        lastTall = null;
        applyAspect(false); // fullscreen: only undoes our own tall-video sizing, otherwise a no-op
        if (isFullscreen()) {
          releaseNativeDrawers();
          return; // leave YouTube's fullscreen layout completely alone
        }
        applySidebarWidth();
        applyHeights();
      }, 250);
    });
  }

  // ------------------------------------------------------------- A-B looper
  // This deliberately follows the original (3.x) implementation: same structure, same event
  // wiring (listeners on the markers themselves, window mousemove in the capture phase) and the
  // same drag maths, because the marker dragging worked well there. Only clear bugs were fixed:
  //   - markers/loop positions reset when a different video starts
  //   - the loop restarts at the real end of the video (the duration used to be rounded)
  //   - the drag no longer stalls when the pointer is over the progress bar, and it is clamped
  //     instead of freezing at the limits
  //   - the right marker's position is the same after a relayout as after dragging (it was 8px off)
  //   - no use of the global `event` that threw in Firefox content scripts
  var looper = { startPos: 0, endPos: -1 };
  var lastVideoId = null;
  var activeMouseUp = null;

  // The original called the global `event.stopPropagation()`; keep that behaviour, minus the exception.
  function stopWindowEvent() {
    var ev = window.event;
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
  }

  function playSafely(v) {
    var p = v.play();
    if (p && typeof p.catch === "function") p.catch(function () {});
  }

  var autoReplayListener = {
    status: 0,
    video: null,
    onend: function () {
      var vp = this;
      vp.currentTime = looper.startPos > 0 ? looper.startPos : 0;
      vp.pause();
      playSafely(vp);
    },
    onpause: function () {
      var vp = this;
      var ct = vp.currentTime;
      var tt = vp.duration;
      if (tt <= ct + 0.01) {
        vp.currentTime = looper.startPos > 0 ? looper.startPos : 0;
        vp.pause();
        playSafely(vp);
      }
    },
    onplay: function () {
      var vp = this;
      vp.loop = true;
    },
    start: function () {
      var v = getVideo();
      if (!v) return;
      this.video = v;
      v.loop = true;
      v.addEventListener("ended", this.onend, false);
      v.addEventListener("pause", this.onpause);
      v.addEventListener("play", this.onplay);
      this.status = 1;
    },
    stop: function () {
      var v = this.video || getVideo();
      if (v) {
        v.loop = false;
        v.removeEventListener("ended", this.onend, false);
        v.removeEventListener("pause", this.onpause, false);
        v.removeEventListener("play", this.onplay, false);
      }
      this.video = null;
      this.status = 0;
    },
    toggle: function () {
      if (this.status === 0) this.start();
      else this.stop();
    }
  };

  var autoReplayWorker = {
    status: 0,
    autoReplyTimer: null,
    start: function () {
      if (this.autoReplyTimer != null) clearInterval(this.autoReplyTimer);
      this.autoReplyTimer = setInterval(function () {
        var v = getVideo();
        if (!v) return;
        var ct = v.currentTime;
        var tt = v.duration;
        if (
          tt <= ct + 0.5 ||
          v.ended === true ||
          (looper.endPos > 0 && ct > looper.endPos) ||
          (looper.startPos > 0 && ct < looper.startPos)
        ) {
          v.currentTime = looper.startPos;
          v.pause();
          playSafely(v);
        }
      }, 500);
      this.status = 1;
    },
    stop: function () {
      if (this.autoReplyTimer != null) clearInterval(this.autoReplyTimer);
      this.autoReplyTimer = null;
      this.status = 0;
    },
    toggle: function () {
      if (this.status === 0) this.start();
      else this.stop();
    }
  };

  // Put the markers where looper.startPos / looper.endPos say (also used after fullscreen / size changes).
  function relocateChooser() {
    var progressbar = $("#movie_player .ytp-progress-bar")[0];
    var v = getVideo();
    var chooserLeft = $("#loop_left");
    var chooserRight = $("#loop_right");
    if (!progressbar || !v || chooserLeft.length === 0 || chooserRight.length === 0) return;
    var dur = v.duration;
    var totalW = progressbar.clientWidth;
    if (!isFinite(dur) || dur <= 0 || !totalW) return;
    chooserLeft.css("left", (looper.startPos * totalW) / dur + "px");
    chooserRight.css("left", (looper.endPos > 0 ? (looper.endPos * totalW) / dur : totalW) + "px");
  }

  function resetLooper() {
    looper.startPos = 0;
    looper.endPos = -1;
    relocateChooser();
  }

  function removeLoopChooser() {
    $("#loop_left").remove();
    $("#loop_right").remove();
  }

  function addLoopChooser() {
    looper.startPos = 0;
    looper.endPos = -1;
    var progressbar = $("#movie_player .ytp-progress-bar")[0];
    var progressbarContainer = $("#movie_player .ytp-progress-bar-container");
    if (progressbarContainer.length === 0) return false;

    var chooser = $(
      '<div id="loop_left" class="" style="display:none"></div>' +
        '<div id="loop_right" class="" style="display:none"></div>'
    );
    progressbarContainer.append(chooser);
    var chooserLeft = progressbarContainer.find("#loop_left");
    var chooserRight = progressbarContainer.find("#loop_right");
    chooserLeft.addClass("loop_left_b");
    chooserRight.addClass("loop_right_b");
    if (progressbar != undefined && "clientWidth" in progressbar) {
      chooserLeft.css("left", "0px");
      chooserRight.css("left", $(progressbar).width() + "px");
    }

    var pX;
    var target;
    var leftX, rightX;
    var offsetX;
    var dragging = false;

    function postoTime(pos) {
      var v = getVideo();
      var totalwidth = progressbar.clientWidth;
      var totalduration = v ? v.duration : NaN;
      return (pos * totalduration) / totalwidth;
    }

    function mouseUp(e) {
      window.removeEventListener("mousemove", divMove, true);
      if (dragging) {
        dragging = false;
        if (progressbar) progressbar.dispatchEvent(new MouseEvent("mouseout", e));
      }
      stopWindowEvent();
    }

    function mouseDown(e) {
      window.addEventListener("mousemove", divMove, true);
      dragging = true;
      target = e.target;
      pX = e.clientX;
      leftX = parseFloat(chooserLeft.css("left"));
      rightX = parseFloat(chooserRight.css("left"));
      offsetX = e.pageX - $(target).offset().left;
      stopWindowEvent();
    }

    function divMove(e) {
      if (e.button == 3 || e.isTrusted === false) {
        return; // our own synthetic hover events below
      }
      var div = target;
      var curX = parseFloat(div.style.left);
      if (isNaN(curX)) {
        curX = 0.0;
      }
      var eattr = {
        screenX: e.screenX,
        screenY: e.screenY,
        clientX: e.clientX - offsetX,
        clientY: e.clientY,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        metaKey: false,
        button: 3,
        buttonid: 3,
        buttons: 0
      };
      if (progressbar) {
        progressbar.dispatchEvent(new MouseEvent("mousemove", eattr));
        progressbar.dispatchEvent(new MouseEvent("mouseover", eattr));
      }
      var nextX = curX + e.clientX - pX;
      // right must > left
      if (div == chooserLeft[0]) {
        nextX = Math.max(0, Math.min(nextX, rightX - 5));
        looper.startPos = postoTime(nextX);
      } else {
        nextX = Math.min(progressbar.clientWidth, Math.max(nextX, leftX + 5));
        looper.endPos = nextX >= progressbar.clientWidth - 1 ? -1 : postoTime(nextX);
      }
      div.style.left = nextX + "px";
      pX = e.clientX;
    }

    if (chooserLeft.length > 0) chooserLeft[0].addEventListener("mousedown", mouseDown, false);
    if (chooserRight.length > 0) chooserRight[0].addEventListener("mousedown", mouseDown, false);
    if (activeMouseUp) window.removeEventListener("mouseup", activeMouseUp, false);
    activeMouseUp = mouseUp;
    window.addEventListener("mouseup", mouseUp, false);
    return true;
  }

  // Rounded 24x24 "repeat" icon, drawn like YouTube's own player icons.
  function loopSvg() {
    return (
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3" ' +
      'stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
  }

  // Copies the play button's shape, so the loop button matches both the old and new player designs.
  function styleLoopButton() {
    var player = document.getElementById("movie_player");
    var btn = document.getElementById("autoloopone");
    var ref = player && player.querySelector(".ytp-play-button");
    if (!btn || !ref || !ref.offsetWidth) return;
    var cs = getComputedStyle(ref);
    var clear = cs.backgroundColor === "transparent" || cs.backgroundColor === "rgba(0, 0, 0, 0)";
    var modern = player.classList.contains("ytp-delhi-modern");
    btn.style.width = ref.offsetWidth + "px";
    btn.style.height = ref.offsetHeight + "px";
    btn.style.margin = cs.margin;
    if (parseFloat(cs.marginRight) === 0) btn.style.marginRight = "8px";
    btn.style.borderRadius = modern && parseFloat(cs.borderRadius) === 0 ? "50%" : cs.borderRadius;
    // don't copy the play button's hover colour
    if (!ref.matches(":hover")) {
      btn.style.backgroundColor = modern && clear ? "rgba(0, 0, 0, 0.3)" : cs.backgroundColor;
    }
    var icon = player.querySelector(".ytp-volume-icon svg");
    var size = (icon && icon.getBoundingClientRect().width) || 24;
    var svg = btn.querySelector("svg");
    svg.style.width = svg.style.height = size + "px";
  }

  // Shows the button/markers in the state of the loop objects (also after YouTube re-renders the controls).
  function paintLoopState() {
    var btn = $("#autoloopone");
    if (btn.length === 0) return;
    var on = autoReplayWorker.status !== 0;
    btn.find("svg").remove();
    btn.append(loopSvg());
    btn.attr("aria-pressed", String(on));
    btn[0].title = on ? "Loop is On" : "Loop is Off";
    $("#loop_left").css("display", on ? "" : "none");
    $("#loop_right").css("display", on ? "" : "none");
    styleLoopButton();
  }

  function addLoopButton() {
    var player = $("#movie_player");
    var playcontroldiv = player.find(".ytp-left-controls");
    if (playcontroldiv.length == 0) playcontroldiv = player.find(".ytp-chrome-controls");
    if (playcontroldiv.length == 0) return false;
    if (playcontroldiv.find("#autoloopone").length != 0) return true;

    var autoloopBtn = $('<button class="ytp-button" id="autoloopone" aria-label="Loop"></button>');

    autoloopBtn.click(function () {
      if ($("#loop_left").length == 0) {
        addLoopChooser();
      }
      autoReplayWorker.toggle();
      autoReplayListener.toggle();
      if (autoReplayWorker.status !== 0 && $("#movie_player").find("#loop_left").length == 0) {
        addLoopChooser();
      }
      paintLoopState();
      relocateChooser();
    });

    autoloopBtn.append(loopSvg());
    autoloopBtn[0].title = "Loop is Off";
    autoloopBtn.prependTo(playcontroldiv);
    paintLoopState();
    // the play button changes size in fullscreen / theater mode: follow it
    var play = player.find(".ytp-play-button")[0];
    if (play && window.ResizeObserver) new ResizeObserver(styleLoopButton).observe(play);
    return true;
  }

  var loopBtnAttempts = 0;
  function ensureLoopButton() {
    if (addLoopButton()) {
      loopBtnAttempts = 0;
      return;
    }
    if (loopBtnAttempts < 5) {
      loopBtnAttempts++;
      setTimeout(ensureLoopButton, 1000);
    }
  }

  function bindLoopHandlers() {
    // relayout the markers after fullscreen / theater-mode changes (the original did this on those buttons)
    $(document).on("click.ystyleLoop", "#movie_player .ytp-fullscreen-button, #movie_player .ytp-size-button", function () {
      setTimeout(relocateChooser, 500);
    });
    $(document).on("fullscreenchange.ystyleLoop webkitfullscreenchange.ystyleLoop mozfullscreenchange.ystyleLoop", function () {
      setTimeout(relocateChooser, 500);
    });
  }

  // ---- keyboard control of the A-B loop ---------------------------------------------
  var toastEl = null;
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "ystyle-toast";
    }
    toastEl.textContent = msg;
    if (!toastEl.parentNode) (document.body || document.documentElement).appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    }, 1400);
  }

  function ensureLoopOn() {
    if ($("#autoloopone").length === 0 && !addLoopButton()) return false;
    if (autoReplayWorker.status === 0) $("#autoloopone")[0].click();
    return autoReplayWorker.status !== 0;
  }

  // which: "a" = loop start at the current time, "b" = loop end at the current time
  function loopMark(which) {
    var v = getVideo();
    if (!v || !isFinite(v.duration) || v.duration <= 0) return false;
    if (!ensureLoopOn()) return false;
    var now = v.currentTime;
    if (which === "a") {
      looper.startPos = now;
      if (looper.endPos > 0 && looper.endPos <= now + 0.5) looper.endPos = -1;
      relocateChooser();
      toast("Loop A  " + secToTs(now));
    } else {
      if (now <= looper.startPos + 0.5) {
        toast("Loop B must be after A");
        return true;
      }
      looper.endPos = now >= v.duration - 0.5 ? -1 : now;
      relocateChooser();
      toast("Loop B  " + secToTs(now));
    }
    return true;
  }

  function loopClear() {
    if ($("#loop_left").length === 0) return false;
    looper.startPos = 0;
    looper.endPos = -1;
    relocateChooser();
    toast("Loop range cleared");
    return true;
  }

  // ---- hide YouTube Shorts (switch in the extension popup) -----------------------------
  function applyShorts() {
    document.documentElement.classList.toggle("ystyle-hide-shorts", S.hide_shorts);
  }

  // ---- ClearType (advanced setting in the extension popup) ------------------------------
  function applyClearType() {
    document.documentElement.classList.toggle("ystyle-cleartype", S.cleartype);
  }

  // ------------------------------------------------------------- navigation
  var navTimer = null;

  function scheduleNavigate() {
    clearTimeout(navTimer);
    navTimer = setTimeout(onNavigate, 60);
  }

  function onNavigate() {
    var key = location.pathname + location.search;
    var changed = key !== lastUrlKey;
    var vidId = getVideoId();
    if (vidId && vidId !== lastVideoId) {
      var prevVideoId = lastVideoId;
      lastVideoId = vidId;
      dropTempTabs(true);
      metaForcedFor = null;
      resetLooper();
      lateTabsTicks = 0; // a new video may get its playlist / description / chat late
      if (prevVideoId !== null) {
        userPickedTab = false;
        if (built) {
          var wantId = DEFAULT_TAB_IDS[S.default_tab];
          var want = tabById(wantId);
          if (want && want.mymenu.css("display") !== "none") {
            activateTab(wantId, false);
          } else if (tabById("recommend_menu")) {
            activateTab("recommend_menu", false);
          }
        }
      }
    }
    if (changed) {
      lastUrlKey = key;
      attempts = 0;
      lastTall = null;
      if (isWatchPage()) nudgeResize(800);
    }

    if (isEnabled()) tightStyle();
    else releasePage();

    applyAspect(false);
    ensureLoopButton();
    ensureLateTabs();
    if (built && isWatchPage()) startLateTabsPoll(false);
    updateMenu();

    watchPanels();
    reconcileLayout();
    [400, 1500, 4000].forEach(function (d) { setTimeout(reconcileLayout, d); });
    if (changed && built) {
      if (currentTab === "meta_menu") autoExpandMeta();
      var cur = tabById(currentTab);
      if (cur && cur.menuid === "list_menu") autoExpandPlaylist();
      else if (cur && cur.menuid === "chat_menu") autoExpandChat();
    }
  }

  function observeTitle() {
    var title = document.querySelector("title");
    if (!title) return null;
    var obs = new MutationObserver(scheduleNavigate);
    obs.observe(title, { subtree: true, characterData: true, childList: true });
    return title;
  }

  // -------------------------------------------------- public API for shortcuts
  window.YS = {
    cycleTab: function (dir) {
      if (!isEnabled() || !built || !isWatchPage()) return false;
      var vis = visibleTabs();
      if (vis.length < 2) return false;
      var idx = -1;
      vis.forEach(function (t, i) {
        if (t.menuid === currentTab) idx = i;
      });
      var next = vis[(idx + dir + vis.length * 2) % vis.length];
      activateTab(next.menuid, true);
      return true;
    },
    // scroll the open sidebar tab by about one screen (smooth or instant, from the popup setting)
    scrollTab: function (dir) {
      if (!isEnabled() || !built || !isWatchPage()) return false;
      var t = tabById(currentTab);
      if (!t || t.mode === "overlay") return false;
      function canScroll(node) {
        if (!node || node.clientHeight <= 0) return false;
        return node.scrollHeight > node.clientHeight + 1;
      }
      function isOverflowScrollable(node) {
        var oy = window.getComputedStyle(node).overflowY;
        return oy === "auto" || oy === "scroll" || oy === "overlay";
      }
      var candidates = [];
      if (t.panel && isNativeDrawerTab(t)) {
        var pContent = t.panel.querySelector("#content");
        if (pContent) candidates.push(pContent);
        candidates.push(t.panel);
        var pInner = t.panel.querySelectorAll("ytd-section-list-renderer, ytd-structured-description-content-renderer, #contents");
        for (var i = 0; i < pInner.length; i++) candidates.push(pInner[i]);
      } else if (t.menuid === "list_menu" && t.div && t.div[0]) {
        var root = t.div[0];
        var listInner = root.querySelectorAll("#items, .playlist-items, #container");
        for (var j = 0; j < listInner.length; j++) candidates.push(listInner[j]);
        candidates.push(root);
      } else if (t.div && t.div[0]) {
        candidates.push(t.div[0]);
      }
      var el = null;
      for (var k = 0; k < candidates.length; k++) {
        if (canScroll(candidates[k]) && isOverflowScrollable(candidates[k])) {
          el = candidates[k];
          break;
        }
      }
      if (!el) {
        for (var m = 0; m < candidates.length; m++) {
          if (canScroll(candidates[m])) {
            el = candidates[m];
            break;
          }
        }
      }
      if (!el) return false;
      el.scrollBy({ top: dir * Math.round(el.clientHeight * 0.8), behavior: S.scroll_mode === "normal" ? "auto" : "smooth" });
      return true;
    },
    loopMark: function (which) {
      return isWatchPage() && loopMark(which);
    },
    loopClear: function () {
      return isWatchPage() && loopClear();
    },
    focusComment: function () {
      if (!isEnabled() || !built || !isWatchPage()) return false;
      var t = tabById("comments_menu");
      if (!t) return false;
      if (currentTab !== "comments_menu") {
        activateTab("comments_menu", true);
      }
      function tryFocus() {
        var root = (isNativeDrawerTab(t) && t.panel) ? t.panel : (t.div && t.div[0]) || commentsdiv[0];
        if (!root) return false;
        var editor = root.querySelector(
          "ytd-commentbox #contenteditable-root, ytd-comment-simplebox-renderer #contenteditable-root, " +
          "ytd-commentbox div[contenteditable='true'], ytd-commentbox textarea"
        );
        if (editor && editor.offsetParent !== null) {
          editor.focus();
          return true;
        }
        var placeholder = root.querySelector(
          "#simplebox-placeholder, ytd-comment-simplebox-renderer #placeholder-area, " +
          "ytd-comment-simplebox-renderer [role='textbox']"
        );
        if (placeholder) {
          if (typeof placeholder.scrollIntoView === "function") {
            placeholder.scrollIntoView({ block: "nearest" });
          }
          if (typeof placeholder.click === "function") placeholder.click();
          setTimeout(function () {
            var box = root.querySelector(
              "ytd-commentbox #contenteditable-root, ytd-comment-simplebox-renderer #contenteditable-root, " +
              "ytd-commentbox div[contenteditable='true'], ytd-commentbox textarea"
            );
            if (box) box.focus();
          }, 80);
          return true;
        }
        return false;
      }
      if (!tryFocus()) {
        setTimeout(tryFocus, 200);
        setTimeout(tryFocus, 500);
      }
      return true;
    }
  };

  // ------------------------------------------------------------------- boot
  function boot() {
    bindGlobalHandlers();
    bindLoopHandlers();

    var watchedTitle = observeTitle();
    // <title> can be replaced by the page; re-attach if that happens
    new MutationObserver(function () {
      var t = document.querySelector("title");
      if (t && t !== watchedTitle) {
        watchedTitle = observeTitle();
        scheduleNavigate();
      }
    }).observe(document.head || document.documentElement, { childList: true });

    document.addEventListener("yt-navigate-finish", scheduleNavigate);
    window.addEventListener("popstate", scheduleNavigate);

    chrome.runtime.onMessage.addListener(function (msg) {
      if (msg && msg.cmd === "hashchange") scheduleNavigate();
    });

    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== "local") return;
      var touched = false;
      Object.keys(DEFAULTS).forEach(function (k) {
        if (changes[k]) {
          S[k] = changes[k].newValue === undefined ? DEFAULTS[k] : changes[k].newValue;
          touched = true;
        }
      });
      if (!touched) return;
      normalizeSettings();
      if (changes.hide_shorts) applyShorts();
      if (changes.cleartype) applyClearType();
      if (changes.tab_color && menu) menu.attr("data-ys-color", S.tab_color);
      if ((changes.tab_display || changes.tab_icons) && built) relabelTabs();
      if (changes.style) {
        if (isEnabled()) onNavigate();
        else recover();
      } else if ((changes.menu_btn_style || changes.menu_gradient) && isEnabled() && built) {
        recover(); // rebuild so the new button style applies without a refresh
        tightStyle();
      }
    });

    applyShorts();
    applyClearType();
    setInterval(function () {
      watchLayout();
      reconcileLayout();
    }, 600);

    onNavigate();
  }

  loadSettings(boot);
})();
