// Toolbar icon state + SPA-navigation nudges for the content script.
// Works with MV2 (Firefox: browserAction) and MV3 (action).
(function () {
  "use strict";

  var action = chrome.action || chrome.browserAction;
  var YT_URL = /^https:\/\/(www\.)?youtube\.com(\/|\?|#|$)/;

  function swallow(result) {
    // Promise-style APIs reject if the tab vanished; callback-style set lastError.
    if (result && typeof result.catch === "function") {
      result.catch(function () {});
    }
  }

  function setIconState(tabId, url) {
    if (!action) return;
    try {
      swallow(YT_URL.test(url || "") ? action.enable(tabId) : action.disable(tabId));
    } catch (e) {
      /* tab closed */
    }
  }

  chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    setIconState(tabId, tab && tab.url);
    if (changeInfo.url && YT_URL.test(changeInfo.url)) {
      try {
        chrome.tabs.sendMessage(tabId, { cmd: "hashchange" }, function () {
          void chrome.runtime.lastError; // content script not ready yet: fine
        });
      } catch (e) {
        /* ignore */
      }
    }
  });

  // Set the right state for tabs that already exist (install / browser start).
  try {
    chrome.tabs.query({}, function (tabs) {
      void chrome.runtime.lastError;
      (tabs || []).forEach(function (t) {
        setIconState(t.id, t.url);
      });
    });
  } catch (e) {
    /* ignore */
  }

  // First install: open the welcome page once. Updates and browser restarts never reopen it.
  chrome.runtime.onInstalled.addListener(function (details) {
    if (!details || details.reason !== "install") return;
    try {
      chrome.tabs.create({ url: chrome.runtime.getURL("onboarding.html") });
    } catch (e) {
      /* ignore */
    }
  });
})();
