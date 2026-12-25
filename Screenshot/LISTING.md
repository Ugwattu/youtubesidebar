# Store listing text (Firefox Add-ons / Chrome Web Store)

## Name
YouTube Sidebar

## Short description (Chrome limit: 132 characters)
Description, comments, related videos, playlist and live chat in a sidebar next to the player. Plus A-B loop and shortcuts.

## Long description
Watch and read at the same time. YouTube Sidebar moves everything that normally sits below and beside the video into one
tidy tabbed sidebar, so the page never needs to scroll while you watch.

**Tabs**
- Info: the video description
- Comments: read and scroll comments without leaving the video
- Related: recommended videos
- Chat: live chat on streams and premieres
- List: the playlist you are playing

**More**
- A-B loop: a loop button in the player and two draggable markers on the progress bar to repeat any part of a video
- Keyboard shortcuts (optional): press G, then H / S / Y / P / W / L / U to jump to Home, Subscriptions, History,
  Playlists, Watch later, Liked videos or You; G then Q focuses search; ] and [ switch sidebar tabs; \ toggles the loop.
  Plain keys only: browser shortcuts such as Ctrl+T or Alt+Left are never touched, and nothing fires while you type.
- Looks like YouTube: the tabs use YouTube's own segmented-button style, including its gradient highlight (optional),
  or a simple flat style
- Choose your default tab and selected-tab color (**Default** follows YouTube's theme; **Red** is an accent option); switch the sidebar on or off from the toolbar popup

**Privacy**
No data is collected, stored remotely or sent anywhere. Settings stay in your browser. The extension makes no network
requests and runs only on youtube.com.

Works on Firefox 140+ and Chrome, Edge and Brave.

## Screenshots (`Screenshot/`) and captions
1. 01-sidebar-related.png - A sidebar next to the player: related videos always in view
2. 02-info-tab.png - Read the description without scrolling
3. 03-comments-tab.png - Comments beside the video
4. 04-live-chat-tab.png - Live chat in the same sidebar
5. 05-playlist-tab.png - Your playlist, one click away
6. 06-ab-loop.png - Loop any part of a video with two draggable markers
7. 07-keyboard-shortcuts.png - Jump around YouTube with the keyboard
8. 08-settings-popup.png - Settings in one click
9. 09-button-styles.png - Pick the look of the tabs
10. 10-onboarding-appearance.png - Onboarding tab-style preview, Default / Red selected-tab color, tab display and default tab

## Permission justifications (for the review forms)
- `storage`: saves your settings (sidebar on/off, default tab, button style, shortcuts on/off) in your browser.
- Host access to `https://www.youtube.com/*` and `https://youtube.com/*`: needed to rearrange the YouTube page and add
  the loop button. The extension does not run anywhere else.
- No remote code, no analytics, no network requests.

## Notes before submitting
- Keep store captures current when the popup or onboarding UI changes. Screenshots 08 and 10 show the updated settings and onboarding UI; the older YouTube-page captures should be refreshed when their underlying layout changes.
- Firefox: `data_collection_permissions` declares "none"; the manifest requires Firefox 140+.
- Keep the license and attribution in sync with the repository README.
