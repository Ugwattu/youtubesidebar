<p align="center">
  <img src="images/youtubesidebar128.png" alt="YouTube Sidebar logo" width="112" height="112">
</p>

<h1 align="center">YouTube Sidebar</h1>

<p align="center">
  Move the <strong>description, comments, related videos, playlist and live chat</strong> into a tabbed sidebar beside the YouTube player.
  Keep watching while you read, browse and use YouTube's docked panels.
</p>

<p align="center">
  <a href="https://github.com/Ugwattu/youtubesidebar/releases/latest">
    <img src="https://img.shields.io/github/v/release/Ugwattu/youtubesidebar?display_name=tag&style=flat-square&color=DC2626" alt="Latest GitHub release">
  </a>
  <a href="https://addons.mozilla.org/firefox/addon/youtubesidebar/">
    <img src="https://img.shields.io/badge/Firefox-140%2B-FF7139?style=flat-square&logo=firefox-browser&logoColor=white" alt="Firefox 140+">
  </a>
  <a href="https://github.com/Ugwattu/youtubesidebar/releases/latest">
    <img src="https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-MV3-2563EB?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome, Edge and Brave MV3">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/license-GPL--3.0-16A34A?style=flat-square" alt="License: GPL-3.0">
  </a>
  <img src="https://img.shields.io/badge/data%20collection-none-0F766E?style=flat-square" alt="No data collection">
</p>

<p align="center">
  <a href="https://ugwattu.github.io/YouTube-SideBar-website/"><strong>🌐 Website</strong></a> ·
  <a href="https://addons.mozilla.org/firefox/addon/youtubesidebar/"><strong>🦊 Firefox Add-ons</strong></a> ·
  <a href="https://github.com/Ugwattu/youtubesidebar/releases/latest"><strong>📦 Latest release</strong></a> ·
  <a href="https://github.com/Ugwattu/youtubesidebar/issues"><strong>🐛 Report an issue</strong></a> ·
  <a href="LICENSE"><strong>📄 License</strong></a>
</p>

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top"><img src="Screenshot/01-sidebar-related.png" alt="Related videos beside the player"><br><strong>Related videos</strong>: always in view beside the player</td>
    <td width="50%" valign="top"><img src="Screenshot/02-info-tab.png" alt="Info tab"><br><strong>Info</strong>: read the description without scrolling the page</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="Screenshot/03-comments-tab.png" alt="Comments tab"><br><strong>Comments</strong>: read and reply while watching</td>
    <td width="50%" valign="top"><img src="Screenshot/04-live-chat-tab.png" alt="Live chat tab"><br><strong>Live chat</strong>: available on streams and premieres</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="Screenshot/05-playlist-tab.png" alt="Playlist tab"><br><strong>Playlist</strong>: the current queue in the sidebar</td>
    <td width="50%" valign="top"><img src="Screenshot/06-ab-loop.png" alt="A-B loop"><br><strong>A-B loop</strong>: repeat a segment using two progress-bar markers</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="Screenshot/07-keyboard-shortcuts.png" alt="Keyboard shortcuts"><br><strong>Keyboard shortcuts</strong>: quick navigation and playback controls</td>
    <td width="50%" valign="top"><img src="Screenshot/08-settings-popup.png" alt="Current settings popup"><br><strong>Settings popup</strong>: tab, appearance and keyboard options</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="Screenshot/09-button-styles.png" alt="Tab button styles"><br><strong>Tab styles</strong>: choose the appearance of the sidebar tabs</td>
    <td width="50%" valign="top"><img src="Screenshot/10-onboarding-appearance.png" alt="Onboarding appearance settings"><br><strong>Onboarding</strong>: preview tab styles and choose the default selected-tab color</td>
  </tr>
</table>

> Screenshots are maintained in `Screenshot/`. The website gallery uses matching copies in its `images/screenshots/` folder; copy updated captures there when changing the gallery.

---

## Features

- **Tabbed sidebar:** Info, Comments, Related, Chat (on live streams and premieres), and List (when a playlist is playing).
- **Default tab:** choose Info, Comments or Related as the tab opened when a video loads.
- **Tab appearance:** choose YouTube, Simple, Glass, Pill, Outline, Underline, Expanding or Stacked styling.
- **Selected-tab color:** choose **Default** to follow YouTube's theme (dark on a light page and light on a dark page), or choose Red.
- **Tab display and icons:** show text, icons, or both; choose among four icon options for each tab.
- **Temporary docked panels:** YouTube's own chapters / “In this video”, transcript and Ask / Gemini panels can dock into the sidebar as temporary tabs when opened.
- **Hide Shorts:** optionally remove Shorts from the menu, Home, search, channels and related videos.
- **A-B loop:** loop a segment with the player button and two draggable progress-bar markers.
- **Keyboard shortcuts:** optional plain-key navigation, tab switching, sidebar scrolling and loop controls.
- **Player sizing:** tall and 4:3 videos are limited to 75% of the window height; other videos are reduced when needed to keep the title and controls visible. Theater and fullscreen are left alone.
- **Local settings:** preferences are stored in the browser. The extension does not collect or send user data.

---

## Install

### Firefox (140+)

- **Recommended:** install from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/youtubesidebar/).
- **GitHub release:** download the signed `.xpi` from the [latest release](https://github.com/Ugwattu/youtubesidebar/releases/latest) after Mozilla approval.
- **Temporary local load:** open `about:debugging` → **This Firefox** → **Load Temporary Add-on** → select the root `manifest.json`.

The manifest also lists Firefox for Android 142+, but the extension targets the desktop YouTube site (`youtube.com` / `www.youtube.com`), not `m.youtube.com`.

### Chrome, Edge and Brave

1. Open the [latest GitHub release](https://github.com/Ugwattu/youtubesidebar/releases/latest) and download its `youtube-sidebar-chrome-<version>.zip` asset.
2. Extract the ZIP.
3. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
4. Enable **Developer mode**.
5. Select **Load unpacked** and choose the extracted folder containing `manifest.json`.

The Chrome package uses Manifest V3. Chrome Web Store distribution, if used, is managed separately from the GitHub release.

---

## Settings reference

| Popup section | Setting | Choices / default |
|---|---|---|
| Top | Sidebar enabled | On by default |
| Top | Hide YouTube Shorts | Off by default |
| Tabs | Default Tab | Info / Comments / Related; default: Related |
| Tabs | Show | Text / Icon / Both; default: Both |
| Appearance | Tab style | YouTube / Simple / Glass / Pill / Outline / Underline / Expanding / Stacked; default: YouTube |
| Appearance | Gradient highlight | On by default; applies to YouTube style |
| Appearance | Selected tab color | Default / Red; default: Default |
| Appearance | Tab icons | Four choices per tab; default icon set |
| Keyboard | Keyboard shortcuts | On by default |
| Keyboard | Tab scrolling | Smooth / Normal; default: Smooth |

The **Default** selected-tab color follows YouTube's current light/dark theme. The older stored value `white` remains unchanged for compatibility; only its visible label changed.

---

## Keyboard shortcuts

Shortcuts are optional and can be switched off in the popup. They use plain keys only; combinations involving Ctrl, Alt, Cmd/Meta, Shift or AltGr are ignored. Shortcuts do not fire while typing in text fields and avoid YouTube's built-in player keys.

| Keys | Action | Keys | Action |
|---|---|---|---|
| `G` then `H` | Home | `]` / `[` | Next / previous sidebar tab |
| `G` then `S` | Subscriptions | `\` or `R` | Loop on / off |
| `G` then `Y` | History | `A` / `B` | Set loop start / end to current time |
| `G` then `P` | Playlists | `X` | Clear the A-B range |
| `G` then `W` | Watch later | `D` / `U` | Scroll open sidebar tab down / up |
| `G` then `L` | Liked videos | `G` then `Q` | Focus search |
| `G` then `U` | You | `Esc` | Leave search / cancel pending `G` sequence |

Hold `D` or `U` to keep scrolling. These keys do not scroll Chat or docked YouTube panels.

---

## Privacy and permissions

- No analytics, tracking, remote code or extension-owned network requests.
- `storage`: saves preferences in the browser.
- `https://www.youtube.com/*` and `https://youtube.com/*`: needed to rearrange the YouTube page and add the A-B loop control.
- The Firefox manifest declares `data_collection_permissions: none`.

---

## Project structure

```text
YouTube Sidebar/
├── background.js              # Toolbar state and first-run onboarding
├── chrome.js                  # YouTube page integration and sidebar behavior
├── shortcuts.js               # Keyboard shortcuts
├── icons.js                   # Tab icons and the icon picker
├── menu.html, vmenu.js        # Toolbar popup and settings logic
├── onboarding.html, .js       # First-run tour and appearance preview
├── tabstyles.css              # Shared tab preview and selected-color styles
├── youtubestyle.css           # YouTube page/sidebar styles
├── manifest.json              # Firefox manifest (MV2)
├── manifest.chrome.json       # Chromium manifest (MV3)
├── images/                    # Extension icons
├── Screenshot/                # Project screenshots and store listing text
├── scripts/                   # Release metadata consistency checks
├── README.md
└── LICENSE
```

`manifest.json` and `manifest.chrome.json` are the browser-specific manifests. Keep their `version` values identical; the shared JavaScript uses the `chrome.*` API namespace supported by the target browsers.

---

## Release and website synchronization

The manifest files are the source of truth for the extension package version. Before publishing, update the version in **both** manifests to the same value and tag the release as `v<version>`. Run `python scripts/check_release_metadata.py` to verify the two manifests, or pass the adjacent website path to also verify the live-release integration and the updated screenshot copies:

```sh
python scripts/check_release_metadata.py --website ../YouTube-SideBar-website
```

The public website reads the latest published release from the GitHub Releases API. It updates the displayed version and the Chrome/Edge/Brave ZIP link from the release assets, so its version badge and download instructions do not need a manual version edit after each release. The README badge also reads the latest GitHub Release dynamically.

The screenshot files are versioned separately: after updating a capture in this repository's `Screenshot/` folder, copy it to the website repository's `images/screenshots/` folder if it appears in the gallery. The extension UI remains the source of truth for those images.

Useful project destinations:

- [Latest GitHub Release](https://github.com/Ugwattu/youtubesidebar/releases/latest)
- [All releases](https://github.com/Ugwattu/youtubesidebar/releases)
- [Project website](https://ugwattu.github.io/YouTube-SideBar-website/)
- [Website source repository](https://github.com/Ugwattu/YouTube-SideBar-website)
- [Issue tracker](https://github.com/Ugwattu/youtubesidebar/issues)

---

## Troubleshooting

| Problem | What to check |
|---|---|
| Firefox says a newer version is required | The manifest requires Firefox 140+ (Android manifest minimum: 142+). |
| Nothing changes on YouTube | Confirm **Sidebar enabled** is on and reload the YouTube tab. The extension runs on `youtube.com` and `www.youtube.com`, not YouTube Music, Studio or `m.youtube.com`. |
| Chat or List is missing | Chat is shown on live streams / premieres; List is shown when a playlist is playing. Info appears after the description has loaded. |
| Shortcuts do not work | Confirm the shortcut switch is on, use a Latin keyboard layout, and make sure focus is not inside a text field. |
| Layout changes after a YouTube redesign | YouTube changes its page structure frequently. Report a reproducible issue with the affected page and browser version. |

---

## License and attribution

A fork of the `youstyle` extension. Distributed under the **GNU General Public License v3.0**; see [`LICENSE`](LICENSE).
