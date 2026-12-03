// YouTube Sidebar - content script
(function () {
  "use strict";
  if (window.__ystyleInit) return;
  window.__ystyleInit = true;

  // ------------------------------------------------------------------ settings
  var STYLE_TIGHT = 11;
  var STYLE_ORIG = 10;
  var BUTTON_STYLE_GOOGLE = "0";
  var DEFAULTS = {
    style: STYLE_TIGHT, // enabled out of the box
    default_tab: "2", // 0 info, 1 comments, 2 related, 3 list
    menu_btn_style: "0",
    shortcuts_enabled: true
  };
  var DEFAULT_TAB_IDS = { "0": "meta_menu", "1": "comments_menu", "2": "recommend_menu", "3": "list_menu" };
  var MENU_TITLES = { comments: "Comments", related: "Related", meta: "Info", chat: "Chat", list: "List" };
  var S = $.extend({}, DEFAULTS);

  function normalizeSettings() {
    S.style = Number(S.style) === STYLE_ORIG ? STYLE_ORIG : STYLE_TIGHT;
    S.default_tab = String(S.default_tab);
    if (!DEFAULT_TAB_IDS[S.default_tab]) S.default_tab = DEFAULTS.default_tab;
    S.menu_btn_style = String(S.menu_btn_style) === "1" ? "1" : "0";
    S.shortcuts_enabled = S.shortcuts_enabled !== false;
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
    return built && menu && inDom(menu) && inDom(sidebardiv) && inDom(commentsdiv);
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
      if (t.mode !== "overlay") t.div.css({ height: h, "overflow-y": "auto" });
    });
    if (playlistdiv.length) playlistdiv.css("--ytd-watch-flexy-panel-max-height", h);
    layoutChat();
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

  function layoutChat() {
    var t = tabById("chat_menu");
    if (!t || currentTab !== "chat_menu" || !menu) return;
    var menuHeight = menu.outerHeight() || 45;
    columnSecondary.css("position", "relative");
    t.div.each(function () {
      var s = this.style;
      s.setProperty("position", "absolute", "important");
      s.setProperty("top", menuHeight + 20 + "px", "important");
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
    t.div.removeAttr("hidden").removeAttr("collapsed");
    t.div.find(CHAT_INNER).each(function () {
      CHAT_INNER_PROPS.forEach(function (p) {
        this.style.setProperty(p, p === "display" ? "block" : p === "width" || p === "height" ? "100%" : "0px", "important");
      }, this);
    });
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
    setTimeout(function () {
      if (!metadiv) return;
      var expand = metadiv.find("#expand, #expand-button, ytd-text-inline-expander[collapsed], #description-inline-expander[collapsed]");
      if (expand.length > 0) {
        expand.css("right", 0);
        expand.each(function () {
          if (typeof this.click === "function") this.click();
        });
      }
    }, 50);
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
  function setFocused(menuid) {
    menu.find(".focused")
      .removeClass("focused")
      .find(".menutxt")
      .removeClass("ytSpecButtonShapeNextFilled")
      .addClass("ytSpecButtonShapeNextTonal");
    var t = tabById(menuid);
    if (t) {
      t.mymenu
        .addClass("focused")
        .find(".menutxt")
        .removeClass("ytSpecButtonShapeNextTonal")
        .addClass("ytSpecButtonShapeNextFilled");
    }
  }

  function showOnly(menuid) {
    tabs.forEach(function (t) {
      var active = t.menuid === menuid;
      if (t.mode === "tab") {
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
    showOnly(menuid);
    if (t.onShow) t.onShow();
    updateMenu();
  }

  function tablizeDiv(cfg) {
    // cfg: div, placeholder, menuid, title, mode, onShow
    var thediv = cfg.div;
    if (cfg.placeholder) cfg.placeholder.insertBefore(thediv);
    if (cfg.mode === "tab") thediv.detach().appendTo(sidebardiv);
    thediv.hide();
    thediv.addClass("ystyle_tab");

    var mymenu = $(
      "<div class='ys_menu title nobr " + cfg.menuid + "'>" +
        "<div class='nobr menutxt ystyle-flex " + cfg.menuid + "'><span href='javascript:;' id='" + cfg.menuid + "'></span></div>" +
        "</div>"
    );
    mymenu.find("span").text(cfg.title);
    menu.append(mymenu);

    var entry = {
      menuid: cfg.menuid,
      div: thediv,
      mode: cfg.mode,
      placeholder: cfg.placeholder,
      mymenu: mymenu,
      onShow: cfg.onShow
    };
    tabs.push(entry);
    mymenu.on("click", function () {
      activateTab(cfg.menuid, true);
    });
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
    $("#youtubestyle_menu_bar").remove();
    $("#comments_holder_old, #meta_holder_old, #playlist_holder_old, #chat_holder_old").remove();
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
    var metaReady = !!(desdiv && metadiv);
    if (!anchorsReady() || (!metaReady && attempts < 4)) {
      if (attempts < 10) {
        attempts++;
        scheduleRetry();
        return;
      }
      if (!anchorsReady()) return; // give up quietly until the next navigation
    }
    attempts = 0;
    build(metaReady);
  }

  function build(metaReady) {
    var google = S.menu_btn_style === BUTTON_STYLE_GOOGLE;

    sidebardiv.children().each(function () {
      $(this).detach().appendTo(recommendsdiv);
    });
    recommendsdiv.appendTo(sidebardiv);
    if (playlistdiv.length) playlistdiv.hide();

    menu = $('<div id="youtubestyle_menu_bar" class="ystyle-menu ystyle-theme-a000 title style-cope yt-simple-endpoint ystyle-flex"></div>');
    sidebardiv.prepend(menu);
    $("<br>").insertAfter(menu);
    tabs = [];
    built = true;
    userPickedTab = false;

    if (metaReady) {
      tablizeDiv({
        div: metadiv,
        placeholder: $("<div id='meta_holder_old'></div>"),
        menuid: "meta_menu",
        title: MENU_TITLES.meta,
        mode: "swap",
        onShow: autoExpandMeta
      });
      var extra = columnPrimary.find("#below").find("div#contents.style-scope.ytd-rich-metadata-row-renderer");
      if (extra.length) metadiv.append(extra);
    }

    tablizeDiv({
      div: commentsdiv,
      placeholder: $("<div id='comments_holder_old'></div>"),
      menuid: "comments_menu",
      title: MENU_TITLES.comments,
      mode: "tab",
      onShow: kickComments
    });
    commentsdiv.removeClass("ytd-watch");

    tablizeDiv({
      div: recommendsdiv,
      menuid: "recommend_menu",
      title: MENU_TITLES.related,
      mode: "tab"
    });

    if (chatdiv.length > 0) {
      tablizeDiv({
        div: chatdiv,
        placeholder: $("<div id='chat_holder_old'></div>"),
        menuid: "chat_menu",
        title: MENU_TITLES.chat,
        mode: "overlay",
        onShow: autoExpandChat
      });
    }

    if (playlistdiv.length === 1) {
      tablizeDiv({
        div: playlistdiv,
        placeholder: $("<div id='playlist_holder_old'></div>"),
        menuid: "list_menu",
        title: MENU_TITLES.list,
        mode: "swap",
        onShow: autoExpandPlaylist
      });
    }

    if (google) {
      menu.find(".menutxt")
        .removeClass("ystyle-flex")
        .addClass("ytSpecButtonShapeNextHost ytSpecButtonShapeNextTonal ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM");
    } else {
      menu.find(".ys_menu").addClass("btnstyle_a");
    }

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

    // playlist / chat contents often arrive a moment later
    setTimeout(updateMenu, 1500);
    setTimeout(updateMenu, 4000);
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

    $("#comments_holder_old").replaceWith(commentsdiv);
    commentsdiv.addClass("ytd-watch").removeClass("ystyle_tab")
      .css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });

    var meta = tabById("meta_menu");
    if (meta) {
      $("#meta_holder_old").replaceWith(meta.div);
      meta.div.removeClass("ystyle_tab").css({ display: "", height: "", "overflow-y": "", "overflow-x": "" });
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
  var aspectTimer = null;
  var aspectResizeTimer = null;
  var lastTall = null;
  var SIZE_PROPS = ["width", "height", "max-width", "max-height", "margin-left", "margin-right", "object-fit"];
  var SIZE_LAYERS = [
    "#player-container-outer", "#player-container-inner", "#player-container", "#player-theater-container",
    "ytd-player", "ytd-player #container", "#movie_player"
  ];

  function getVideo() {
    return $("#movie_player video.html5-main-video")[0] || $("#movie_player video")[0] || null;
  }

  function enforcePlayerSize(ratio) {
    var maxH = Math.floor(window.innerHeight * 0.75);
    var primary = document.querySelector("#primary");
    var availW = primary ? primary.clientWidth : window.innerWidth;
    var w = Math.min(Math.floor(maxH * ratio), availW);
    var h = Math.floor(w / ratio);
    SIZE_LAYERS.forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      el.style.setProperty("width", w + "px", "important");
      el.style.setProperty("height", h + "px", "important");
      el.style.setProperty("max-width", w + "px", "important");
      el.style.setProperty("max-height", h + "px", "important");
      el.style.setProperty("margin-left", "auto", "important");
      el.style.setProperty("margin-right", "auto", "important");
    });
    var vid = getVideo();
    if (vid) {
      vid.style.setProperty("width", w + "px", "important");
      vid.style.setProperty("height", h + "px", "important");
      vid.style.setProperty("object-fit", "contain", "important");
    }
  }

  function clearPlayerSize() {
    var els = SIZE_LAYERS.map(function (sel) { return document.querySelector(sel); });
    els.push(getVideo());
    els.forEach(function (el) {
      if (!el) return;
      SIZE_PROPS.forEach(function (p) { el.style.removeProperty(p); });
    });
    lastTall = null;
  }

  function applyAspect(isResizeEvent) {
    if (!document.body.classList.contains("ystyle-active")) return;
    var flexy = document.querySelector("ytd-watch-flexy");
    var vid = getVideo();
    if (!flexy || !vid || !vid.videoWidth || !vid.videoHeight) return;
    var ratio = vid.videoWidth / vid.videoHeight;
    // 4:3 and narrower are clamped to 75% of the window height because the page can't scroll
    var tall = ratio <= 1.4 && !flexy.hasAttribute("fullscreen");
    if (tall) {
      if (lastTall !== true) {
        lastTall = true;
        $("body").addClass("ystyle-tall-video");
      }
      enforcePlayerSize(ratio);
    } else if (lastTall !== false) {
      lastTall = false;
      $("body").removeClass("ystyle-tall-video");
      clearPlayerSize();
      lastTall = false;
      if (!isResizeEvent) window.dispatchEvent(new Event("resize"));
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
  function bindGlobalHandlers() {
    $(window).on("resize.ystyle", function () {
      if (!isEnabled() || !document.body.classList.contains("ystyle-active")) return;
      clearTimeout(aspectResizeTimer);
      aspectResizeTimer = setTimeout(function () {
        applyHeights();
        applyAspect(true);
      }, 150);
    });
    $(document).on("fullscreenchange.ystyle webkitfullscreenchange.ystyle mozfullscreenchange.ystyle", function () {
      if (!isEnabled() || !document.body.classList.contains("ystyle-active")) return;
      setTimeout(function () {
        applySidebarWidth();
        applyHeights();
        lastTall = null;
        applyAspect(false);
      }, 250);
    });
  }

  // ------------------------------------------------------------- A-B looper
  var looper = { startPos: 0, endPos: -1 };
  var loopOn = false;
  var loopTimer = null;
  var loopVideo = null;
  var loopBtnAttempts = 0;
  var drag = null;

  function loopEnded() {
    this.currentTime = looper.startPos > 0 ? looper.startPos : 0;
    var p = this.play();
    if (p && p.catch) p.catch(function () {});
  }
  function loopPaused() {
    if (isFinite(this.duration) && this.duration <= this.currentTime + 0.01) loopEnded.call(this);
  }
  function loopPlayed() {
    this.loop = true;
  }

  function startLoop() {
    var vid = getVideo();
    if (!vid) return;
    loopVideo = vid;
    vid.loop = true;
    vid.addEventListener("ended", loopEnded, false);
    vid.addEventListener("pause", loopPaused, false);
    vid.addEventListener("play", loopPlayed, false);
    clearInterval(loopTimer);
    loopTimer = setInterval(function () {
      var v = getVideo();
      if (!v || !isFinite(v.duration) || v.duration <= 0) return;
      var ct = v.currentTime;
      var pastEnd = looper.endPos > 0 ? ct > looper.endPos : v.ended || ct >= v.duration - 0.5;
      var beforeStart = looper.startPos > 0 && ct < looper.startPos - 0.25;
      if (pastEnd || beforeStart) {
        v.currentTime = looper.startPos > 0 ? looper.startPos : 0;
        if (v.paused || v.ended) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        }
      }
    }, 500);
  }

  function stopLoop() {
    clearInterval(loopTimer);
    loopTimer = null;
    var vid = loopVideo || getVideo();
    if (vid) {
      vid.loop = false;
      vid.removeEventListener("ended", loopEnded, false);
      vid.removeEventListener("pause", loopPaused, false);
      vid.removeEventListener("play", loopPlayed, false);
    }
    loopVideo = null;
  }

  function progressBar() {
    return $("#movie_player .ytp-progress-bar")[0] || null;
  }

  function relocateChooser() {
    var bar = progressBar();
    var vid = getVideo();
    var left = $("#loop_left");
    var right = $("#loop_right");
    if (!bar || !vid || !left.length || !right.length || !isFinite(vid.duration) || vid.duration <= 0) return;
    var totalW = bar.clientWidth;
    left.css("left", (looper.startPos * totalW) / vid.duration + "px");
    right.css("left", (looper.endPos > 0 ? (looper.endPos * totalW) / vid.duration - 8 : totalW - 8) + "px");
  }

  function resetLooper() {
    looper.startPos = 0;
    looper.endPos = -1;
    relocateChooser();
  }

  function ensureChooser() {
    var container = $("#movie_player .ytp-progress-bar-container");
    if (container.length === 0) return false;
    if (container.find("#loop_left").length === 0) {
      var left = $('<div id="loop_left" class="loop_left_b" style="display:none"></div>');
      var right = $('<div id="loop_right" class="loop_right_b" style="display:none"></div>');
      container.append(left).append(right);
      var bar = progressBar();
      if (bar) {
        left.css("left", "0px");
        right.css("left", $(bar).width() + "px");
      }
      left[0].addEventListener("mousedown", chooserDown, false);
      right[0].addEventListener("mousedown", chooserDown, false);
    }
    return true;
  }

  function chooserDown(e) {
    var left = $("#loop_left");
    var right = $("#loop_right");
    drag = {
      target: e.target,
      pX: e.clientX,
      leftX: parseFloat(left.css("left")) || 0,
      rightX: parseFloat(right.css("left")) || 0,
      offsetX: e.pageX - $(e.target).offset().left
    };
    window.addEventListener("mousemove", chooserMove, true);
    e.stopPropagation();
  }

  function chooserUp(e) {
    if (!drag) return;
    drag = null;
    window.removeEventListener("mousemove", chooserMove, true);
    var bar = progressBar();
    if (bar) bar.dispatchEvent(new MouseEvent("mouseout", { clientX: e.clientX, clientY: e.clientY }));
    e.stopPropagation();
  }

  function chooserMove(e) {
    if (!drag) return;
    var bar = progressBar();
    var vid = getVideo();
    if (!bar || !vid || e.target === bar || !isFinite(vid.duration)) return;
    var div = drag.target;
    var curX = parseFloat(div.style.left);
    if (isNaN(curX)) curX = 0;
    var eattr = {
      screenX: e.screenX, screenY: e.screenY, clientX: e.clientX - drag.offsetX, clientY: e.clientY,
      ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, button: 3, buttons: 0
    };
    bar.dispatchEvent(new MouseEvent("mousemove", eattr));
    bar.dispatchEvent(new MouseEvent("mouseover", eattr));
    var nextX = curX + e.clientX - drag.pX;
    var toTime = function (pos) { return (pos * vid.duration) / bar.clientWidth; };
    if (div.id === "loop_left") {
      if (nextX > drag.rightX - 5 || nextX < 0) return;
      looper.startPos = toTime(nextX);
    } else {
      if (nextX < drag.leftX + 5 || nextX > bar.clientWidth) return;
      looper.endPos = toTime(nextX);
    }
    div.style.left = nextX + "px";
    drag.pX = e.clientX;
  }

  function loopSvg(on) {
    var path =
      "M26.466,21.04 L30.966,16 L27.8,16 C26.873,11.435 22.841,8 18.001,8 C12.474,8 8,12.477 8,18 C8,23.523 12.474,28 18.001,28 C21.181,28 24.009,26.511 25.841,24.197 L24.005,22.361 C22.652,24.217 20.471,25.427 18.001,25.427 C13.899,25.427 10.569,22.101 10.569,18 C10.569,13.898 13.899,10.572 18.001,10.572 C21.407,10.572 24.268,12.871 25.142,16 L21.966,16 L26.466,21.04";
    return (
      '<svg width="100%" height="100%" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
      '<defs><path id="ytpaloop-10" d="' + path + '"' + (on ? "" : ' fill="#cccccc" fill-opacity="0.5"') + "></path></defs>" +
      '<g><use xlink:href="#ytpaloop-10" class="ytp-svg-shadow"/><use xlink:href="#ytpaloop-10" class="ytp-svg-fill"/></g></svg>'
    );
  }

  function setLoop(on) {
    loopOn = on;
    var btn = $("#autoloopone");
    btn.find("svg").remove();
    btn.append(loopSvg(on));
    btn[0].title = on ? "Loop is On" : "Loop is Off";
    if (on) {
      ensureChooser();
      startLoop();
      $("#loop_left, #loop_right").css("display", "");
      relocateChooser();
    } else {
      stopLoop();
      $("#loop_left, #loop_right").css("display", "none");
    }
  }

  function addLoopButton() {
    var player = $("#movie_player");
    var controls = player.find(".ytp-left-controls");
    if (controls.length === 0) controls = player.find(".ytp-chrome-controls");
    if (controls.length === 0) return false;
    if (controls.find("#autoloopone").length !== 0) return true;

    var ref = player.find(".ytp-play-button");
    var btn = $('<button class="ytp-button" id="autoloopone"> </button>');
    btn.css({
      width: (ref.width() || 46) + "px",
      height: (ref.height() || 36) + "px",
      "vertical-align": ref.css("vertical-align") || "top",
      "margin-right": "10px"
    });
    btn.append(loopSvg(false));
    btn[0].title = "Loop is Off";
    btn.on("click", function () {
      setLoop(!loopOn);
    });
    btn.prependTo(controls);
    if (loopOn) setLoop(true);
    return true;
  }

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
    window.addEventListener("mouseup", chooserUp, false);
    $(document).on("click.ystyleLoop", "#movie_player .ytp-fullscreen-button, #movie_player .ytp-size-button", function () {
      setTimeout(relocateChooser, 500);
    });
    $(document).on("fullscreenchange.ystyleLoop webkitfullscreenchange.ystyleLoop mozfullscreenchange.ystyleLoop", function () {
      setTimeout(relocateChooser, 500);
    });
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
    if (changed) {
      lastUrlKey = key;
      attempts = 0;
      lastTall = null;
      resetLooper();
    }

    if (isEnabled()) tightStyle();
    else releasePage();

    applyAspect(false);
    ensureLoopButton();
    updateMenu();

    if (changed && built) {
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
      if (changes.style) {
        if (isEnabled()) onNavigate();
        else recover();
      } else if (changes.menu_btn_style && isEnabled() && built) {
        recover(); // rebuild so the new button style applies without a refresh
        tightStyle();
      }
    });

    onNavigate();
  }

  loadSettings(boot);
})();
