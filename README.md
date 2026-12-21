<p align="center">
  <img src="images/youtubesidebar128.png" alt="YouTube Sidebar icon" width="96" height="96">
</p>

<h1 align="center">YouTube Sidebar</h1>

Move the **description, comments, related videos, playlist and live chat** into a tabbed sidebar next to the video,
so you can read and watch at the same time without scrolling the page. Also includes an **A-B loop** for the player
and optional **keyboard shortcuts**.

Works in **Firefox** (140+) and **Chrome / Edge / Brave** from one shared codebase.

## Screenshots

| | |
|---|---|
| ![Related videos always in view](Screenshot/01-sidebar-related.png)<br>**Related videos** always in view | ![Description without scrolling](Screenshot/02-info-tab.png)<br>**Info:** read the description without scrolling |
| ![Comments beside the video](Screenshot/03-comments-tab.png)<br>**Comments** beside the video | ![Live chat in the sidebar](Screenshot/04-live-chat-tab.png)<br>**Live chat** in the same sidebar |
| ![Playlist tab](Screenshot/05-playlist-tab.png)<br>**Playlist** one click away | ![A-B loop](Screenshot/06-ab-loop.png)<br>**A-B loop** with two draggable markers |
| ![Keyboard shortcuts](Screenshot/07-keyboard-shortcuts.png)<br>**Keyboard shortcuts** | ![Settings popup](Screenshot/08-settings-popup.png)<br>**Settings** in one click |
| ![Button styles](Screenshot/09-button-styles.png)<br>**Button styles** | |

## Features

- **Tabbed sidebar:** Info, Comments, Related, Chat (on live streams / premieres) and List (when playing a playlist).
  Pick which tab opens by default.
- **No page scrolling on video pages**, so the video and the sidebar always fit the window. Every other YouTube page
  (Home, Search, Channels...) scrolls normally.
- **Temporary tabs:** nothing is opened for you. When you open one of YouTube's own panels (chapters / "In this video",
  transcript with its search box, Ask / Gemini), it is docked into the sidebar as an extra tab instead of pushing the tab
  bar down. The tab disappears when you close the panel or pick a normal tab.
- **Hide Shorts:** a switch in the extension popup removes Shorts from the menu, Home, search, channels and related
  videos.
- **A-B loop:** a loop button in the player controls and two draggable markers on the progress bar.
- **Keyboard shortcuts** for navigating YouTube (can be switched off).
- **Tall / 4:3 video handling:** such videos are limited to 75% of the window height so controls stay visible.
- **Tab icons:** each tab has an icon, and you pick it from 4 choices per tab. Show text, icon or both (popup setting).
- **Advanced settings:** icon choices, button style and keyboard scrolling live in a collapsible section of the popup.
- **Welcome page:** a short first-run tour (also under "Quick tour" in the popup).
- **Two button styles:** YouTube-style or Simple.
- **Private:** no data is collected or sent anywhere. Settings stay in your browser (`storage.local`).

## Install

### Quick start (read this first)

The repository root is **not** an add-on and has no `manifest.json`. Pointing a browser at the repo root or at
`manifests/` fails with *"does not contain a valid manifest"*. Load the **built** folder or zip instead.

| Browser | What to select |
|---|---|
| **Firefox** (140+) | `about:debugging` -> This Firefox -> Load Temporary Add-on -> **`dist/firefox/manifest.json`** (or `dist/youtube-sidebar-firefox-<version>.zip`) |
| **Chrome / Edge / Brave** | `chrome://extensions` -> turn on Developer mode -> Load unpacked -> the **`dist/chrome`** folder |

`dist/` is included in the release zip. If it is missing (for example after a fresh `git clone`), create it:

```bash
python3 scripts/build.py
```

Temporary add-ons in Firefox are removed when the browser closes. For permanent installation, publish the Firefox zip to
addons.mozilla.org (or sign it); the Chrome zip can be uploaded to the Chrome Web Store.

## Using it

### Sidebar
Open any video. The tab bar appears above the related videos. Click a tab to switch. Turn the sidebar on or off, choose
the default tab and the button style from the toolbar popup (click the extension icon on a YouTube tab). Changes apply to
all open YouTube tabs immediately.

### A-B loop
1. Click the loop button at the left of the player controls (it says "Loop is Off" on hover).
2. Two white markers appear above the progress bar. Drag the left marker to set the start (A) and the right marker to
   set the end (B).
3. The video now repeats between A and B. With the markers left at both ends, the whole video loops.
4. Click the button again (or press `\`) to turn the loop off.

The markers reset when you open a different video. The loop code follows the original 3.x implementation on purpose. The loop works independently of the "Sidebar enabled" switch.

### Keyboard shortcuts
Turn them on or off with the **Keyboard shortcuts** switch in the popup (on by default).

| Keys | Action |
|---|---|
| `G` then `H` | Home |
| `G` then `S` | Subscriptions |
| `G` then `Y` | History |
| `G` then `P` | Playlists |
| `G` then `W` | Watch later |
| `G` then `L` | Liked videos |
| `G` then `U` | You |
| `G` then `Q` | Focus the search box |
| `]` / `[` | Next / previous sidebar tab |
| `\` or `R` | Loop on / off |
| `A` / `B` | Set the loop start / end to the current time (turns the loop on) |
| `X` | Clear the A-B range |
| `D` / `U` | Scroll the open sidebar tab down / up (hold to keep scrolling) |
| `Esc` | Leave the search box; also cancels a pending `G` |

After you press `G`, a small hint lists the follow-up keys for 1.5 seconds.

They are built not to collide with anything:
- **Plain keys only.** Any key press with Ctrl, Alt, Cmd/Meta, Shift or AltGr is ignored, so browser shortcuts such as
  Ctrl+T or Alt+Left are never touched.
- **Never while typing** in a text field, the search box or any editable element.
- **Avoids** `/` and `'` (Firefox quick find) and every key the YouTube player uses (`k j l f m c t i o w`, digits,
  `, . < >`, arrows, space). Seeking with the arrow keys, volume with up/down and mute with `M` are YouTube's own and
  are deliberately not duplicated.
- While a `G` sequence is pending, the next key is captured so YouTube does not also act on it
  (`G` then `L` opens Liked videos and does not also seek forward).

## Settings

| Setting | Where | Default |
|---|---|---|
| Sidebar enabled | popup | on |
| Keyboard shortcuts | popup | on |
| Default tab (Info / Comments / Related / List) | popup | Related |
| Tab display (Text / Icon / Both) | popup | Both |
| Button style (YouTube / Simple) | popup | YouTube |
| Hide YouTube Shorts | popup | off |
| Keyboard tab scrolling (Smooth / Normal) | popup | Smooth |

Settings are stored with `storage.local`. Values from versions before 4.0 (which used the page's `localStorage`) are
migrated once automatically.

## Troubleshooting

| Problem | What to try |
|---|---|
| Firefox: *"File ... does not contain a valid manifest"* | You selected the repo root or `manifests/`. Select `dist/firefox/manifest.json` (see Install). |
| Firefox refuses to install / "requires a newer version" | `strict_min_version` is 140. Update Firefox, or lower the value in `manifests/manifest.firefox.json` and rebuild (AMO's linter will warn). |
| Nothing happens on YouTube | Check the popup: *Sidebar enabled* must be on. The extension only runs on `www.youtube.com` and `youtube.com`, not YouTube Music, Studio or the mobile site. Reload the tab after (re)installing. |
| A tab is missing | **Chat** only appears on live streams / premieres, **List** only when a playlist is playing, **Info** needs a loaded description. Related and Comments are always shown. |
| Shortcuts do nothing | Make sure the switch is on and focus isn't inside a text field. Shortcuts use the key's character, so they depend on your keyboard layout. |
| Video area is black but audio plays | Fixed in 4.0.1 (the extension used to clear YouTube's inline player sizes). Make sure you are on 4.0.1 or newer. |
| Can't drag the loop markers | Fixed in 4.0.2. Turn the loop on first; the markers only exist while the loop is on. Make sure you are on 4.0.2 or newer. |
| Layout looks wrong after a YouTube redesign | YouTube changes its page structure often. See "Limits" below. |

## Development

### Repository layout
```
youtube-sidebar/
│   ├── chrome.js             content script: sidebar, tabs, scroll lock, A-B loop
│   ├── shortcuts.js          content script: keyboard shortcuts
│   ├── background.js         toolbar-icon state (works as MV2 and MV3)
│   ├── menu.html, vmenu.js   toolbar popup
│   ├── youtubestyle.css
│   ├── jquery.min.js         jQuery 3.6.1
│   ├── manifest.firefox.json   MV2, browser_action, gecko settings
│   └── manifest.chrome.json    MV3, action service worker, host_permissions
│   └── images/
└── dist/                     generated, git-ignored
```

The only differences between the browsers are the two manifest files. The JavaScript is identical: it uses the `chrome.*`
namespace (which Firefox also supports) and `chrome.action || chrome.browserAction`.

### Build
```bash
python3 scripts/build.py            # both
python3 scripts/build.py firefox    # or: chrome
```
Output goes to `dist/firefox/`, `dist/chrome/` and `dist/youtube-sidebar-<browser>-<version>.zip`. Only Python 3 is
needed. The build fails if a manifest references a file that isn't packaged and prints the exact file to load.

To release: bump `version` in `package.json`, update `CHANGELOG.md`, run the build.
After any change in `src/`, rebuild and click *Reload* on the add-on.

### Tests
```bash
npm install
npx playwright install chromium
npm test                                      # mock page (66) + player size / loop (28)
npm run build:chrome && npm run test:e2e      # real Chrome extension (22)
npm run build:firefox && npm run lint:firefox # AMO-style lint (web-ext)
```
The tests cover sidebar build / teardown / rebuild, scroll unlocking on non-video pages, fresh-install defaults,
shortcuts (including that modifier combos, typing and unrelated keys are never intercepted), the popup switches, the
player's inline sizes across fullscreen and page changes, and loop-marker dragging.

**Firefox itself is not automated**, so after changes smoke-test the Firefox build by hand: sidebar tabs, scrolling on
Home, `G` then `S`, fullscreen on and off, going Home and back to a video, dragging the A-B markers, popup switches.

### Adding a shortcut
Edit the `NAV` table (or the key handler) in `src/shortcuts.js` and the list in `src/menu.html` and this README.
Keep the rules above: plain keys only, ignore typing, avoid keys YouTube or the browser use.

## Limits
- YouTube's markup changes often. The sidebar depends on element IDs such as `#related`, `#comments`, `#chat-container`,
  `#top-row` and `#bottom-row`. If a tab stops appearing, start in `initAnchors()` in `src/chrome.js`.
- The extension never rewrites YouTube's player sizes except for tall / 4:3 videos, and it restores them exactly when
  that no longer applies.
- Shortcuts match the typed character, so non-Latin keyboard layouts need the Latin layout active.

## Credits and license
A fork of the *youstyle* extension. No license file is included in this repository yet; add one (and check the license of
the project this was forked from) before publishing.
