// Tab icons (Tabler Icons, MIT licence, outline set). Shared by the content script, the popup and the welcome page.
// Each icon is the inner markup of a 24x24 stroke SVG. The user picks one icon per tab (setting "tab_icons").
var YSB_ICON_LIB = {
  meta_menu: {
    name: "Info",
    options: [
      { id: "info-circle", label: "Circle", svg: "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\"/><path d=\"M12 9h.01\"/><path d=\"M11 12h1v4h1\"/>" },
      { id: "file-description", label: "Document", svg: "<path d=\"M14 3v4a1 1 0 0 0 1 1h4\"/><path d=\"M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2\"/><path d=\"M9 17h6\"/><path d=\"M9 13h6\"/>" },
      { id: "align-left", label: "Lines", svg: "<path d=\"M4 6l16 0\"/><path d=\"M4 12l10 0\"/><path d=\"M4 18l14 0\"/>" },
      { id: "article", label: "Article", svg: "<path d=\"M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M7 8h10\"/><path d=\"M7 12h10\"/><path d=\"M7 16h10\"/>" }
    ]
  },
  comments_menu: {
    name: "Comments",
    options: [
      { id: "message-circle", label: "Bubble", svg: "<path d=\"M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1\"/>" },
      { id: "message", label: "Square", svg: "<path d=\"M8 9h8\"/><path d=\"M8 13h6\"/><path d=\"M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12\"/>" },
      { id: "message-2", label: "Tail", svg: "<path d=\"M8 9h8\"/><path d=\"M8 13h6\"/><path d=\"M9 18h-3a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-3l-3 3l-3 -3\"/>" },
      { id: "message-dots", label: "Dots", svg: "<path d=\"M12 11v.01\"/><path d=\"M8 11v.01\"/><path d=\"M16 11v.01\"/><path d=\"M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3l12 0\"/>" }
    ]
  },
  recommend_menu: {
    name: "Related",
    options: [
      { id: "layout-list", label: "Cards", svg: "<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -2\"/><path d=\"M4 16a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -2\"/>" },
      { id: "list-details", label: "Details", svg: "<path d=\"M13 5h8\"/><path d=\"M13 9h5\"/><path d=\"M13 15h8\"/><path d=\"M13 19h5\"/><path d=\"M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/><path d=\"M3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/>" },
      { id: "arrows-shuffle", label: "Shuffle", svg: "<path d=\"M18 4l3 3l-3 3\"/><path d=\"M18 20l3 -3l-3 -3\"/><path d=\"M3 7h3a5 5 0 0 1 5 5a5 5 0 0 0 5 5h5\"/><path d=\"M21 7h-5a4.978 4.978 0 0 0 -3 1m-4 8a4.984 4.984 0 0 1 -3 1h-3\"/>" },
      { id: "category", label: "Grid", svg: "<path d=\"M4 4h6v6h-6l0 -6\"/><path d=\"M14 4h6v6h-6l0 -6\"/><path d=\"M4 14h6v6h-6l0 -6\"/><path d=\"M14 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/>" }
    ]
  },
  list_menu: {
    name: "List",
    options: [
      { id: "playlist", label: "Playlist", svg: "<path d=\"M11 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M17 17v-13h4\"/><path d=\"M13 5h-10\"/><path d=\"M3 9l10 0\"/><path d=\"M9 13h-6\"/>" },
      { id: "list-numbers", label: "Numbered", svg: "<path d=\"M11 6h9\"/><path d=\"M11 12h9\"/><path d=\"M12 18h8\"/><path d=\"M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4\"/><path d=\"M6 10v-6l-2 2\"/>" },
      { id: "stack-2", label: "Stack", svg: "<path d=\"M12 4l-8 4l8 4l8 -4l-8 -4\"/><path d=\"M4 12l8 4l8 -4\"/><path d=\"M4 16l8 4l8 -4\"/>" },
      { id: "list-check", label: "Check", svg: "<path d=\"M3.5 5.5l1.5 1.5l2.5 -2.5\"/><path d=\"M3.5 11.5l1.5 1.5l2.5 -2.5\"/><path d=\"M3.5 17.5l1.5 1.5l2.5 -2.5\"/><path d=\"M11 6l9 0\"/><path d=\"M11 12l9 0\"/><path d=\"M11 18l9 0\"/>" }
    ]
  },
  chat_menu: {
    name: "Chat",
    options: [
      { id: "messages", label: "Messages", svg: "<path d=\"M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10\"/><path d=\"M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2\"/>" },
      { id: "bubble-text", label: "Bubble", svg: "<path d=\"M7 10h10\"/><path d=\"M9 14h5\"/><path d=\"M12.4 3a5.34 5.34 0 0 1 4.906 3.239a5.333 5.333 0 0 1 -1.195 10.6a4.26 4.26 0 0 1 -5.28 1.863l-3.831 2.298v-3.134a2.668 2.668 0 0 1 -1.795 -3.773a4.8 4.8 0 0 1 2.908 -8.933a5.33 5.33 0 0 1 4.287 -2.16\"/>" },
      { id: "broadcast", label: "Live", svg: "<path d=\"M18.364 19.364a9 9 0 1 0 -12.728 0\"/><path d=\"M15.536 16.536a5 5 0 1 0 -7.072 0\"/><path d=\"M11 13a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>" },
      { id: "message-chatbot", label: "Bot", svg: "<path d=\"M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12\"/><path d=\"M9.5 9h.01\"/><path d=\"M14.5 9h.01\"/><path d=\"M9.5 13a3.5 3.5 0 0 0 5 0\"/>" }
    ]
  }
};
var YSB_TAB_IDS = ["meta_menu", "comments_menu", "recommend_menu", "list_menu", "chat_menu"];
var YSB_DEFAULT_ICONS = {"meta_menu": "info-circle", "comments_menu": "message-circle", "recommend_menu": "layout-list", "list_menu": "playlist", "chat_menu": "broadcast"};

// Returns a complete {menuid: iconId} map, replacing anything missing or unknown with the default.
function YSB_NORMALIZE_ICONS(map) {
  var out = {};
  map = map && typeof map === "object" ? map : {};
  YSB_TAB_IDS.forEach(function (menuid) {
    var wanted = map[menuid];
    var ok = YSB_ICON_LIB[menuid].options.some(function (o) { return o.id === wanted; });
    out[menuid] = ok ? wanted : YSB_DEFAULT_ICONS[menuid];
  });
  return out;
}

// SVG markup for a tab's icon. iconId is optional (defaults to the tab's default icon).
// Returns "" for tabs that have no icon (temporary YouTube panels).
function YSB_ICON_SVG(menuid, cls, iconId) {
  var group = YSB_ICON_LIB[menuid];
  if (!group) return "";
  var found = null;
  group.options.forEach(function (o) {
    if (o.id === (iconId || YSB_DEFAULT_ICONS[menuid])) found = o;
  });
  if (!found) found = group.options[0];
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" class="' + (cls || "ystyle-tabicon") + '" width="18" height="18" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    found.svg + "</svg>"
  );
}

// Builds the icon picker (one row per tab, four icons each) inside `container`.
// `selected` is the current {menuid: iconId} map; `onChange(map)` is called with the new full map.
// Plain DOM only, so it works in the popup and on the welcome page. Style it with .ip-row/.ip-label/.ip-opts/.ip-opt.
function YSB_RENDER_PICKER(container, selected, onChange) {
  var current = YSB_NORMALIZE_ICONS(selected);
  container.textContent = "";
  YSB_TAB_IDS.forEach(function (menuid) {
    var group = YSB_ICON_LIB[menuid];
    var row = document.createElement("div");
    row.className = "ip-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", group.name + " icon");
    var label = document.createElement("span");
    label.className = "ip-label";
    label.textContent = group.name;
    var opts = document.createElement("div");
    opts.className = "ip-opts";
    group.options.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ip-opt";
      b.title = o.label;
      b.setAttribute("aria-label", group.name + ": " + o.label);
      b.setAttribute("aria-pressed", String(current[menuid] === o.id));
      var iconNode = YSB_ICON_NODE(menuid, "ip-svg", o.id);
      if (iconNode) b.appendChild(iconNode);
      b.addEventListener("click", function () {
        current[menuid] = o.id;
        Array.prototype.forEach.call(opts.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        onChange(YSB_NORMALIZE_ICONS(current));
      });
      opts.appendChild(b);
    });
    row.appendChild(label);
    row.appendChild(opts);
    container.appendChild(row);
  });
}

function YSB_ICON_NODE(menuid, cls, choice) {
  var svg = YSB_ICON_SVG(menuid, cls, choice);
  if (!svg) return null;
  var doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  var root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg") return null;
  return document.importNode(root, true);
}
