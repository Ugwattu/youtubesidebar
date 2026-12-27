// Popup: reads and writes extension storage directly. Every open YouTube tab reacts
// through storage.onChanged, so no tab lookup or messaging is needed here.
(function () {
  "use strict";

  var DEFAULTS = { style: 11, default_tab: "2", menu_btn_style: "0", menu_gradient: true, tab_color: "white", shortcuts_enabled: true, hide_shorts: false, cleartype: false, scroll_mode: "smooth", tab_display: "both", tab_icons: YSB_DEFAULT_ICONS };
  var STYLE_ORIG = 10;
  var STYLE_TIGHT = 11;

  var sidebarSwitch = document.getElementById("toggleswitcher");
  var shortcutSwitch = document.getElementById("shortcutswitcher");
  var gradientSwitch = document.getElementById("gradientswitcher");
  var shortsSwitch = document.getElementById("shortsswitcher");
  var cleartypeSwitch = document.getElementById("cleartypeswitcher");
  var iconPicker = document.getElementById("iconpicker");

  function checkRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }

  chrome.storage.local.get(DEFAULTS, function (s) {
    void chrome.runtime.lastError;
    s = s || DEFAULTS;
    sidebarSwitch.checked = Number(s.style) !== STYLE_ORIG;
    shortcutSwitch.checked = s.shortcuts_enabled !== false;
    gradientSwitch.checked = s.menu_gradient !== false;
    gradientSwitch.disabled = String(s.menu_btn_style) !== "0"; // only applies to the YouTube button style
    shortsSwitch.checked = s.hide_shorts === true;
    cleartypeSwitch.checked = s.cleartype === true;
    checkRadio("scroll_mode", s.scroll_mode === "normal" ? "normal" : "smooth");
    checkRadio("tab_display", s.tab_display === "text" || s.tab_display === "icon" ? s.tab_display : "both");
    YSB_RENDER_PICKER(iconPicker, s.tab_icons, function (map) {
      chrome.storage.local.set({ tab_icons: map });
    });
    checkRadio("default_tab", String(s.default_tab) === "3" ? "2" : String(s.default_tab)); // "3" (List) is no longer offered
    checkRadio("tab_color", s.tab_color === "red" ? "red" : "white");
    checkRadio("menu_btn_style", String(s.menu_btn_style));
  });

  sidebarSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ style: sidebarSwitch.checked ? STYLE_TIGHT : STYLE_ORIG });
  });

  shortcutSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ shortcuts_enabled: shortcutSwitch.checked });
  });

  shortsSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ hide_shorts: shortsSwitch.checked });
  });

  cleartypeSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ cleartype: cleartypeSwitch.checked });
  });

  gradientSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ menu_gradient: gradientSwitch.checked });
  });

  ["default_tab", "menu_btn_style", "scroll_mode", "tab_display", "tab_color"].forEach(function (name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        var update = {};
        update[name] = input.value;
        chrome.storage.local.set(update);
        if (name === "menu_btn_style") gradientSwitch.disabled = input.value !== "0";
      });
    });
  });

  document.getElementById("reseticons").addEventListener("click", function (e) {
    e.preventDefault();
    chrome.storage.local.set({ tab_icons: YSB_DEFAULT_ICONS });
    YSB_RENDER_PICKER(iconPicker, YSB_DEFAULT_ICONS, function (map) {
      chrome.storage.local.set({ tab_icons: map });
    });
  });

  document.getElementById("tourlink").addEventListener("click", function (e) {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL("onboarding.html") });
    window.close();
  });
})();
