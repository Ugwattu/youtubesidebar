// Popup: reads and writes extension storage directly. Every open YouTube tab reacts
// through storage.onChanged, so no tab lookup or messaging is needed here.
(function () {
  "use strict";

  var DEFAULTS = { style: 11, default_tab: "2", menu_btn_style: "0", shortcuts_enabled: true };
  var STYLE_ORIG = 10;
  var STYLE_TIGHT = 11;

  var sidebarSwitch = document.getElementById("toggleswitcher");
  var shortcutSwitch = document.getElementById("shortcutswitcher");

  function checkRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }

  chrome.storage.local.get(DEFAULTS, function (s) {
    void chrome.runtime.lastError;
    s = s || DEFAULTS;
    sidebarSwitch.checked = Number(s.style) !== STYLE_ORIG;
    shortcutSwitch.checked = s.shortcuts_enabled !== false;
    checkRadio("default_tab", String(s.default_tab));
    checkRadio("menu_btn_style", String(s.menu_btn_style));
  });

  sidebarSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ style: sidebarSwitch.checked ? STYLE_TIGHT : STYLE_ORIG });
  });

  shortcutSwitch.addEventListener("change", function () {
    chrome.storage.local.set({ shortcuts_enabled: shortcutSwitch.checked });
  });

  ["default_tab", "menu_btn_style"].forEach(function (name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
      input.addEventListener("change", function () {
        if (!input.checked) return;
        var update = {};
        update[name] = input.value;
        chrome.storage.local.set(update);
      });
    });
  });
})();
