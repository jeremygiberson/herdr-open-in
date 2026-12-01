// The "open in" launcher's rules, with no Herdr imports so node can test them
// (mods/open-in/test). mods/my-tabs keeps an identical copy: mods can't import
// across folders.

// group "main": its own row in the menu. group "terminal": listed in the Terminal submenu.
// dirs: where the bundle lives when it isn't in an Applications folder.
// flags: the app doesn't open a folder handed to it, so start a new instance with these before the folder.
const APPS = [
  { id: "finder", name: "Finder", group: "main", bundle: "Finder.app", dirs: ["/System/Library/CoreServices"] },
  { id: "vscode", name: "VS Code", group: "main", bundle: "Visual Studio Code.app" },
  { id: "terminal", name: "Terminal", group: "terminal", bundle: "Terminal.app", dirs: ["/System/Applications/Utilities"] },
  { id: "iterm", name: "iTerm", group: "terminal", bundle: "iTerm.app" },
  { id: "warp", name: "Warp", group: "terminal", bundle: "Warp.app" },
  { id: "ghostty", name: "Ghostty", group: "terminal", bundle: "Ghostty.app" },
  { id: "kitty", name: "kitty", group: "terminal", bundle: "kitty.app" },
  { id: "alacritty", name: "Alacritty", group: "terminal", bundle: "Alacritty.app", flags: ["--working-directory"] },
  { id: "wezterm", name: "WezTerm", group: "terminal", bundle: "WezTerm.app", flags: ["start", "--cwd"] },
  { id: "hyper", name: "Hyper", group: "terminal", bundle: "Hyper.app" },
  { id: "tabby", name: "Tabby", group: "terminal", bundle: "Tabby.app" },
  { id: "rio", name: "Rio", group: "terminal", bundle: "Rio.app", flags: ["--working-dir"] },
];

/** Every place an app could be: `{ id, path }`, an app's preferred place first. */
export function candidates(home) {
  return APPS.flatMap(a => (a.dirs ?? ["/Applications", `${home}/Applications`]).map(dir => ({ id: a.id, path: `${dir}/${a.bundle}` })));
}

/** The apps that exist, in table order, from the output of `ls -d <every candidate path>`. */
export function installed(lsStdout, home) {
  const found = new Set(lsStdout.split("\n").map(line => line.trim()).filter(Boolean));
  const places = candidates(home);
  return APPS.flatMap(a => {
    const at = places.find(c => c.id === a.id && found.has(c.path));
    return at ? [{ id: a.id, name: a.name, group: a.group, app: at.path }] : [];
  });
}

/** Arguments for `open` that show `dir` in the app (`{ id, app }`), as a process of its own. */
export function openArgs(app, dir) {
  const flags = APPS.find(a => a.id === app.id)?.flags;
  return flags ? ["-na", app.app, "--args", ...flags, dir] : ["-a", app.app, dir];
}

/** The folder Copy path copies: the focused pane's, else the tab's, else the space's. */
export function copyPath({ focused, tab, space } = {}) {
  return focused || tab || space || null;
}

/** An app's cached icon, as `image()` wants it. */
export function iconPath(id) {
  return `mods/open-in/icons/${id}.png`;
}

// The dropdown: a main card on the right, the Terminal submenu flying out to its left.
export const MAIN_W = 240, SUB_W = 230, GAP = 4, PAD = 8, ROW = 31;

const trim = path => (path && path.length > 1 ? path.replace(/\/+$/, "") : path) || null;

/** Whether apps get a second "(pane)" row: the focused pane is somewhere else than the space
 *  (`at`: `{ launch, pane, machine }`), on this computer. */
export function splits(at) {
  const space = trim(at?.launch), pane = trim(at?.pane);
  return Boolean(space && pane && space !== pane && !at.machine);
}

/** An app's rows: itself, then its pane variant when the folders differ. */
export function variants(app, at) {
  return splits(at) ? [app, { ...app, pane: true }] : [app];
}

/** The folder an action opens: the space's, or the focused pane's for a pane variant. */
export function targetDir(action, at) {
  return (action.pane && at.pane) || at.launch;
}

/** An action's name in the menu and on the button. */
export function label(action) {
  return action.pane ? `${action.name} (pane)` : action.name;
}

/** The last part of a path, to tell two rows apart. */
export function folderName(path) {
  if (!path) return "";
  return trim(path).split("/").pop() || "/";
}

/** The popup's size for that many terminal apps, and how far down the submenu starts
 *  (beside the Terminal row). `split`: every app has two rows. */
export function menuSize(terminals, split) {
  const each = split ? 2 : 1;
  const subTop = 2 * each * ROW; // Finder and VS Code are above the Terminal row
  const main = (2 * each + 2) * ROW + 23, sub = subTop + terminals * each * ROW + 12;
  return { width: SUB_W + GAP + MAIN_W + 2 * PAD, height: Math.max(main, sub) + 2 * PAD, subTop };
}
