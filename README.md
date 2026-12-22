&lt;p align=&quot;center&quot;&gt;
  &lt;img src=&quot;images/youtubesidebar128.png&quot; alt=&quot;YouTube Sidebar icon&quot; width=&quot;96&quot; height=&quot;96&quot;&gt;
&lt;/p&gt;

&lt;h1 align=&quot;center&quot;&gt;YouTube Sidebar&lt;/h1&gt;

&lt;p align=&quot;center&quot;&gt;
  &lt;a href=&quot;https://ugwattu.github.io/YouTube-SideBar-website/&quot;&gt;Website&lt;/a&gt; ·
  &lt;a href=&quot;https://addons.mozilla.org/firefox/addon/youtubesidebar/&quot;&gt;Firefox Add-ons&lt;/a&gt; ·
  &lt;a href=&quot;https://github.com/Ugwattu/youtubesidebar/releases&quot;&gt;Releases&lt;/a&gt; ·
  &lt;a href=&quot;LICENSE&quot;&gt;License (GPL-3.0)&lt;/a&gt;
&lt;/p&gt;

Move the **description, comments, related videos, playlist, and live chat** into a tabbed sidebar next to the video,
so you can read and watch at the same time without scrolling the page. Also includes docked temporary panels
(chapters, transcript, Ask / Gemini), an **A-B loop** for the player, **Hide Shorts**, custom tab icons, and
optional **keyboard shortcuts**.

Works in **Firefox** (140+) and **Chrome / Edge / Brave** from one shared codebase (v4.5.4).

## Screenshots

| | |
|---|---|
| <br>**Related videos** always in view | <br>**Info:** read the description without scrolling |
| <br>**Comments** beside the video | <br>**Live chat** in the same sidebar |
| <br>**Playlist** one click away | <br>**A-B loop** with two draggable markers |
| <br>**Keyboard shortcuts** | <br>**Settings** in one click |
| <br>**Button styles** | |

## Features

- **Tabbed sidebar:** Info, Comments, Related, Chat (on live streams / premieres), and List (when playing a playlist). Pick which tab opens by default.
- **No page scrolling on video pages**, so the video and the sidebar always fit the window. Every other YouTube page (Home, Search, Channels…) scrolls normally.
- **Temporary docked panels:** nothing is opened for you. When you open one of YouTube's own panels (chapters / "In this video", transcript with its search box, Ask / Gemini), it docks into the sidebar as an extra tab instead of pushing the tab bar down. The tab disappears when you close the panel or pick a normal tab.
- **Hide Shorts:** a switch in the extension popup removes Shorts from the menu, Home, search, channels, and related videos.
- **A-B loop:** a loop button in the player controls and two draggable markers on the progress bar.
- **Keyboard shortcuts** for navigating YouTube (can be switched off).
- **Tall / 4:3 video handling:** limited to 75% of the window height so controls stay visible.
- **Tab icons:** 4 icon choices per tab. Show text, icon, or both (popup setting).
- **Advanced settings:** icon choices, button style, and keyboard scrolling live in a collapsible section of the popup.
- **Welcome page:** a short first-run tour (also accessible from the popup).
- **Two button styles:** YouTube-style or Simple.
- **Private:** no data is collected or sent anywhere (`data_collection_permissions: none`). Settings stay in your browser (`storage.local`).

## Install

### Firefox (140+)
- **Recommended:** Install directly from [Firefox Add-ons](https://www.google.com/search?q=https%3A%2F%2Faddons.mozilla.org%2Ffirefox%2Faddon%2Fyoutubesidebar%2F).
- **From GitHub Releases:** Download the signed `.xpi` attached to the latest [GitHub Release](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2FUgwattu%2Fyoutubesidebar%2Freleases).
- **Temporary local load:** Open `about:debugging` → **This Firefox** → **Load Temporary Add-on** → select `manifest.json` in the repo root.

### Chrome / Edge / Brave
1. Download `youtube-sidebar-chrome-4.5.4.zip` from the [GitHub Releases](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2FUgwattu%2Fyoutubesidebar%2Freleases) page and extract it.
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder (containing `manifest.json`).

## Using it

### Sidebar
Open any video. The tab bar appears above the related videos. Click a tab to switch. Turn the sidebar on or off, choose the default tab, pick tab icons, toggle Hide Shorts, or switch button styles from the toolbar popup (click the extension icon on a YouTube tab). Changes apply to all open YouTube tabs immediately.

### A-B loop
1. Click the loop button at the left of the player controls (it says "Loop is Off" on hover).
2. Two white markers appear above the progress bar. Drag the left marker to set the start (A) and the right marker to set the end (B).
3. The video now repeats between A and B. With the markers left at both ends, the whole video loops.
4. Click the button again (or press `\` / `R`) to turn the loop off.

Markers reset when you open a different video. The loop works independently of the **Sidebar enabled** switch.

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

Shortcuts are built not to collide with anything:
- **Plain keys only.** Any key press with Ctrl, Alt, Cmd/Meta, Shift, or AltGr is ignored, so browser shortcuts such as `Ctrl+T` or `Alt+Left` are never touched.
- **Never while typing** in a text field, the search box, or any editable element.
- **Avoids** `/` and `'` (Firefox quick find) and every key the YouTube player uses (`k j l f m c t i o w`, digits, `, . < >`, arrows, space).
- While a `G` sequence is pending, the next key is captured so YouTube does not also act on it.

## Settings

| Setting | Where | Default |
|---|---|---|
| Sidebar enabled | popup | on |
| Keyboard shortcuts | popup | on |
| Hide YouTube Shorts | popup | off |
| Default tab (Info / Comments / Related / List) | popup | Related |
| Tab display (Text / Icon / Both) | popup | Both |
| Tab icons (4 choices per tab) | popup → Advanced | default set |
| Button style (YouTube / Simple) | popup → Advanced | YouTube |
| Keyboard tab scrolling (Smooth / Normal) | popup → Advanced | Smooth |

Settings are stored locally with `storage.local`. Values from versions before 4.0 (which used the page's `localStorage`) are migrated once automatically.

## Troubleshooting

| Problem | What to try |
|---|---|
| Firefox refuses to install / "requires a newer version" | `strict_min_version` is `140.0` (Android: `142.0`). Update Firefox to 140+. |
| Nothing happens on YouTube | Check the popup: **Sidebar enabled** must be on. The extension only runs on `www.youtube.com` and `youtube.com`, not YouTube Music, Studio, or the mobile site. Reload the tab after installing. |
| A tab is missing | **Chat** only appears on live streams / premieres, **List** only when a playlist is playing, **Info** needs a loaded description. Related and Comments are always shown. |
| Shortcuts do nothing | Make sure the switch is on and focus isn't inside a text field. Shortcuts match the typed character, so non-Latin keyboard layouts need the Latin layout active. |
| Layout looks wrong after a YouTube redesign | YouTube changes its page structure often. See **Limits** below. |

## Development

### Repository layout
```text
YouTube SideBar/
├── chrome.js               content script: sidebar, docked panels, scroll lock, A-B loop
├── shortcuts.js            content script: keyboard shortcuts
├── icons.js                custom tab icon definitions & picker helper
├── background.js           toolbar-icon state (works as MV2 and MV3)
├── menu.html, vmenu.js     toolbar popup
├── onboarding.html, .js    first-run welcome tour
├── youtubestyle.css        sidebar & tab styling
├── jquery.min.js           jQuery 3.6.1
├── manifest.json           Firefox manifest (MV2, browser_action, gecko settings)
├── manifest.chrome.json    Chrome / Edge / Brave manifest (MV3, service worker)
├── images/                 extension icons (16, 19, 38, 48, 128 px)
├── Screenshot/             store & documentation screenshots
├── .github/workflows/
│   └── release.yml         automated AMO signing & GitHub Releases workflow
└── LICENSE                 GNU General Public License v3.0
```

The only differences between the browser targets are `manifest.json` (Firefox MV2) and `manifest.chrome.json` (Chrome MV3). The JavaScript is shared using the `chrome.*` namespace and `chrome.action || chrome.browserAction`.

### Releasing
Push a version tag (e.g., `git tag v4.5.5 && git push origin v4.5.5`) or run **Actions → Release → Run workflow** with a version number. The GitHub Actions workflow:
1. Updates `version` in `manifest.json` and `manifest.chrome.json`.
2. Builds `dist/firefox/` and `dist/chrome/` (zipped as `youtube-sidebar-chrome-<version>.zip`).
3. Submits the Firefox build to `addons.mozilla.org` for review and publishes the GitHub Release with the Chrome zip.
4. Attaches the signed Firefox `.xpi` to the GitHub Release once AMO approves it (re-run with `only_attach: true` if approval takes longer than 30 minutes).

### Adding a shortcut
Edit the navigation table or key handler in `shortcuts.js`, then update the shortcut list in `menu.html` and this `README.md`. Keep the rules above: plain keys only, ignore typing, and avoid keys YouTube or the browser already use.

## Limits
- YouTube's markup changes often. The sidebar depends on element IDs such as `#related`, `#comments`, `#chat-container`, `#top-row`, and `#bottom-row`.
- The extension only adjusts player height for tall / 4:3 videos and restores inline player sizes when that no longer applies.
- Shortcuts match the typed character, so non-Latin keyboard layouts need the Latin layout active.

## Credits and License
A fork of the *youstyle* extension. Licensed under the **GNU General Public License v3.0** — see [LICENSE](https://www.google.com/search?q=LICENSE) for the full text.
