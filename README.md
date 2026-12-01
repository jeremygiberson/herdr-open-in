# herdr-open-in

A [Herdr](https://herdr.dev) mod that adds an "Open in" split button to the tab bar. One click opens the active space's folder in your last-used app; the chevron opens a dropdown with Finder, VS Code, your installed terminal apps, and Copy path.

![Open-in dropdown](screenshot.png)

## Features

- **Split button** — The icon repeats your last action (e.g. open in VS Code); the chevron opens the full menu
- **Auto-detected terminal apps** — Scans for Terminal, iTerm, Warp, Ghostty, kitty, Alacritty, WezTerm, Hyper, Tabby, and Rio; shows only the ones installed
- **Terminal submenu** — Terminal apps fly out in a submenu beside the main menu
- **Pane variant** — When the focused pane's folder differs from the space's folder, each app gets a second "(pane)" row that opens the pane's folder instead
- **Copy path** — Copies the most specific folder path (focused pane > active tab > space) to the clipboard
- **Cached icons** — Each app's icon is extracted from its bundle via JXA on first use and cached as a PNG
- **Remembers last action** — Your most recent choice becomes the split button's one-click action

![Split button in the tab bar](screenshot-button.png)

## Supported apps

| App | Bundle | Notes |
|-----|--------|-------|
| Finder | Finder.app | Opens a Finder window |
| VS Code | Visual Studio Code.app | Opens the folder |
| Terminal | Terminal.app | System terminal |
| iTerm | iTerm.app | |
| Warp | Warp.app | |
| Ghostty | Ghostty.app | |
| kitty | kitty.app | |
| Alacritty | Alacritty.app | Uses `--working-directory` flag |
| WezTerm | WezTerm.app | Uses `start --cwd` flags |
| Hyper | Hyper.app | |
| Tabby | Tabby.app | |
| Rio | Rio.app | Uses `--working-dir` flag |

## Structure

| File | Purpose |
|------|---------|
| `main.js` | View class: dropdown rendering, app discovery, icon caching |
| `open-in-logic.js` | Pure rules: app candidates, install detection, menu sizing (testable standalone) |
| `open-in-ui.js` | Split button component and action execution |
| `test/open-in-logic.test.mjs` | Unit tests for the logic module |

## Installation

Copy the `open-in/` folder into `~/.config/herdr-app/mods/open-in/`.

The split button is designed to be embedded in a tab bar mod. If you use a custom tab bar, import and render `openInButton(t)` from `open-in-ui.js`.

## License

MIT
