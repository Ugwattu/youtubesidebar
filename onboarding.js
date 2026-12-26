// First-run welcome page. Opened once by background.js on install; also reachable from the popup ("Quick tour").
// Every choice is written to extension storage straight away, exactly like the popup does.
(function () {
  "use strict";

  var DEFAULTS = { default_tab: "2", menu_btn_style: "0", tab_color: "white", shortcuts_enabled: true, hide_shorts: false, tab_display: "both", tab_icons: YSB_DEFAULT_ICONS };
  var TABS = [
    ["meta_menu", "Info"],
    ["comments_menu", "Comments"],
    ["recommend_menu", "Related"],
    ["list_menu", "List"],
    ["chat_menu", "Chat"]
  ];
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  var dots = document.getElementById("dots");
  var current = 0;
  var mode = "both";
  var style = "0";
  var color = "white";

  // previews follow the system theme, like the rest of this page
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() { document.documentElement.toggleAttribute("dark", dark.matches); }
  dark.addEventListener("change", applyTheme);
  applyTheme();
  var icons = YSB_NORMALIZE_ICONS(null);

  steps.forEach(function () {
    var d = document.createElement("span");
    d.className = "dot";
    dots.appendChild(d);
  });

  function drawBar(el, m, map) {
    map = map || icons;
    el.textContent = "";
    var seg = style !== "0" && style !== "1";
    var stacked = style === "expanding" || style === "stacked";
    if (stacked) m = "both";
    el.className = "bar ysb-bar" + (seg ? " ysb-track" : "");
    el.setAttribute("data-ys-style", style);
    el.setAttribute("data-ys-color", color);
    TABS.forEach(function (t, i) {
      var tab = document.createElement("div");
      tab.className = "tab" + (seg ? " ysb-seg" : "") + (i === 2 ? " focused" : "");
      var host = document.createElement("span");
      host.className = "tabhost ysb-hasicon";
      if (m !== "text") { var iconNode = YSB_ICON_NODE(t[0], "tabicon", map[t[0]]); if (iconNode) host.appendChild(iconNode); }
      if (m !== "icon") {
        var s = document.createElement("span");
        s.className = "ystyle-tablabel";
        s.textContent = t[1];
        host.appendChild(s);
      }
      tab.appendChild(host);
      tab.title = t[1];
      el.appendChild(tab);
    });
  }

  function show(n) {
    current = Math.max(0, Math.min(steps.length - 1, n));
    steps.forEach(function (s, i) { s.classList.toggle("on", i === current); });
    Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === current); });
    document.getElementById("back").style.visibility = current === 0 ? "hidden" : "visible";
    document.getElementById("skip").style.visibility = current === steps.length - 1 ? "hidden" : "visible";
    document.getElementById("next").textContent = current === 0 ? "Get started" : current === steps.length - 1 ? "Open YouTube" : "Next";
  }

  function finish(openYouTube) {
    chrome.storage.local.set({ onboarded: true }, function () {
      void chrome.runtime.lastError;
      if (openYouTube) window.location.href = "https://www.youtube.com/";
      else window.close();
    });
  }

  function checkRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }

  function redraw() {
    drawBar(document.getElementById("introbar"), "both");
    drawBar(document.getElementById("prevbar"), mode);
    drawBar(document.getElementById("iconbar"), "both");
  }
  redraw();

  chrome.storage.local.get(DEFAULTS, function (s) {
    void chrome.runtime.lastError;
    s = s || DEFAULTS;
    mode = s.tab_display === "text" || s.tab_display === "icon" ? s.tab_display : "both";
    checkRadio("tab_display", mode);
    checkRadio("default_tab", String(s.default_tab) === "3" ? "2" : String(s.default_tab)); // "3" (List) is no longer offered
    checkRadio("menu_btn_style", String(s.menu_btn_style));
    document.getElementById("shortcuts").checked = s.shortcuts_enabled !== false;
    document.getElementById("shorts").checked = s.hide_shorts === true;
    icons = YSB_NORMALIZE_ICONS(s.tab_icons);
    style = String(s.menu_btn_style);
    if (!document.querySelector('input[name="menu_btn_style"][value="' + style + '"]')) style = "0";
    color = s.tab_color === "red" ? "red" : "white";
    checkRadio("menu_btn_style", style);
    checkRadio("tab_color", color);
    redraw();
    renderPicker();
  });

  function renderPicker() {
    YSB_RENDER_PICKER(document.getElementById("iconpicker"), icons, function (map) {
      icons = map;
      chrome.storage.local.set({ tab_icons: icons });
      drawBar(document.getElementById("iconbar"), "both");
      drawBar(document.getElementById("prevbar"), mode);
    });
  }
  document.getElementById("reseticons").addEventListener("click", function () {
    icons = YSB_NORMALIZE_ICONS(null);
    chrome.storage.local.set({ tab_icons: icons });
    drawBar(document.getElementById("iconbar"), "both");
    drawBar(document.getElementById("prevbar"), mode);
    renderPicker();
  });

  ["tab_display", "default_tab", "menu_btn_style", "tab_color"].forEach(function (name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        var u = {};
        u[name] = input.value;
        chrome.storage.local.set(u);
        if (name === "tab_display") mode = input.value;
        if (name === "menu_btn_style") style = input.value;
        if (name === "tab_color") color = input.value;
        redraw();
      });
    });
  });
  document.getElementById("shortcuts").addEventListener("change", function (e) {
    chrome.storage.local.set({ shortcuts_enabled: e.target.checked });
  });
  document.getElementById("shorts").addEventListener("change", function (e) {
    chrome.storage.local.set({ hide_shorts: e.target.checked });
  });

  document.getElementById("back").addEventListener("click", function () { show(current - 1); });
  document.getElementById("next").addEventListener("click", function () {
    if (current === steps.length - 1) finish(true);
    else show(current + 1);
  });
  document.getElementById("skip").addEventListener("click", function () { finish(false); });

  show(0);
})();
