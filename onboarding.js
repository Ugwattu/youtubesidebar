// First-run welcome page. Opened once by background.js on install; also reachable from the popup ("Quick tour").
// Every choice is written to extension storage straight away, exactly like the popup does.
(function () {
  "use strict";

  var DEFAULTS = { default_tab: "2", menu_btn_style: "0", shortcuts_enabled: true, hide_shorts: false, tab_display: "both", tab_icons: YSB_DEFAULT_ICONS };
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
  var icons = YSB_NORMALIZE_ICONS(null);

  steps.forEach(function () {
    var d = document.createElement("span");
    d.className = "dot";
    dots.appendChild(d);
  });

  function drawBar(el, m, map) {
    map = map || icons;
    el.textContent = "";
    TABS.forEach(function (t, i) {
      var tab = document.createElement("div");
      tab.className = "tab" + (i === 2 ? " sel" : "");
      if (m !== "text") tab.insertAdjacentHTML("beforeend", YSB_ICON_SVG(t[0], "tabicon", map[t[0]]));
      if (m !== "icon") {
        var s = document.createElement("span");
        s.textContent = t[1];
        tab.appendChild(s);
      }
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

  drawBar(document.getElementById("introbar"), "both");

  chrome.storage.local.get(DEFAULTS, function (s) {
    void chrome.runtime.lastError;
    s = s || DEFAULTS;
    mode = s.tab_display === "text" || s.tab_display === "icon" ? s.tab_display : "both";
    checkRadio("tab_display", mode);
    checkRadio("default_tab", String(s.default_tab));
    checkRadio("menu_btn_style", String(s.menu_btn_style));
    document.getElementById("shortcuts").checked = s.shortcuts_enabled !== false;
    document.getElementById("shorts").checked = s.hide_shorts === true;
    icons = YSB_NORMALIZE_ICONS(s.tab_icons);
    drawBar(document.getElementById("prevbar"), mode);
    drawBar(document.getElementById("iconbar"), "both");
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

  ["tab_display", "default_tab", "menu_btn_style"].forEach(function (name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        var u = {};
        u[name] = input.value;
        chrome.storage.local.set(u);
        if (name === "tab_display") {
          mode = input.value;
          drawBar(document.getElementById("prevbar"), mode);
        }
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
