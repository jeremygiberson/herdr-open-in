// node --test mods/open-in/test/*.test.mjs   (from ~/.config/herdr-app)
import { test } from "node:test";
import assert from "node:assert/strict";
import { candidates, installed, openArgs, copyPath, iconPath } from "../open-in-logic.js";

const HOME = "/Users/me";

test("candidates look in the system folder, /Applications and ~/Applications", () => {
  const paths = candidates(HOME).map(c => c.path);
  assert.ok(paths.includes("/System/Library/CoreServices/Finder.app"));
  assert.ok(paths.includes("/System/Applications/Utilities/Terminal.app"));
  assert.ok(paths.includes("/Applications/iTerm.app"));
  assert.ok(paths.includes("/Users/me/Applications/iTerm.app"));
});

test("installed lists only the apps ls found, terminals in table order", () => {
  const ls = "/Applications/Warp.app\n/Applications/Ghostty.app\n/System/Applications/Utilities/Terminal.app\n/System/Library/CoreServices/Finder.app\n";
  const apps = installed(ls, HOME);
  assert.deepEqual(apps.map(a => [a.id, a.group, a.app]), [
    ["finder", "main", "/System/Library/CoreServices/Finder.app"],
    ["terminal", "terminal", "/System/Applications/Utilities/Terminal.app"],
    ["warp", "terminal", "/Applications/Warp.app"],
    ["ghostty", "terminal", "/Applications/Ghostty.app"],
  ]);
});

test("installed lists an app once when it is in both Applications folders", () => {
  const apps = installed("/Users/me/Applications/iTerm.app\n/Applications/iTerm.app\n", HOME);
  assert.deepEqual(apps.map(a => a.app), ["/Applications/iTerm.app"]);
});

test("installed finds an app that is only in ~/Applications", () => {
  const apps = installed("/Users/me/Applications/Visual Studio Code.app\n", HOME);
  assert.deepEqual(apps.map(a => [a.id, a.name, a.app]), [["vscode", "VS Code", "/Users/me/Applications/Visual Studio Code.app"]]);
});

test("installed is empty when ls printed nothing", () => {
  assert.deepEqual(installed("", HOME), []);
});

test("openArgs hands the folder to an app that opens folders itself", () => {
  assert.deepEqual(openArgs({ id: "ghostty", app: "/Applications/Ghostty.app" }, "/tmp/my proj"),
    ["-a", "/Applications/Ghostty.app", "/tmp/my proj"]);
});

test("openArgs starts a new instance with a working-directory flag for terminals that need one", () => {
  assert.deepEqual(openArgs({ id: "alacritty", app: "/Applications/Alacritty.app" }, "/tmp/p"),
    ["-na", "/Applications/Alacritty.app", "--args", "--working-directory", "/tmp/p"]);
  assert.deepEqual(openArgs({ id: "wezterm", app: "/Applications/WezTerm.app" }, "/tmp/p"),
    ["-na", "/Applications/WezTerm.app", "--args", "start", "--cwd", "/tmp/p"]);
});

test("copyPath prefers the focused pane, then the tab, then the space", () => {
  assert.equal(copyPath({ focused: "/a", tab: "/b", space: "/c" }), "/a");
  assert.equal(copyPath({ focused: null, tab: "/b", space: "/c" }), "/b");
  assert.equal(copyPath({ focused: "", tab: undefined, space: "/c" }), "/c");
});

test("copyPath is null when nothing has a folder", () => {
  assert.equal(copyPath({ focused: null, tab: null, space: null }), null);
  assert.equal(copyPath({}), null);
});

test("iconPath names the cached app icon by id, under the app home", () => {
  assert.equal(iconPath("ghostty"), "mods/open-in/icons/ghostty.png");
});

// Pane rows: a second row per app when the focused pane is somewhere else than the space.
import { splits, variants, targetDir, label, folderName, menuSize } from "../open-in-logic.js";

const GHOSTTY = { id: "ghostty", name: "Ghostty", group: "terminal", app: "/Applications/Ghostty.app" };

test("splits only when the focused pane's folder differs from the space's", () => {
  assert.equal(splits({ launch: "/w/api", pane: "/w" }), true);
  assert.equal(splits({ launch: "/w/api", pane: "/w/api" }), false);
  assert.equal(splits({ launch: "/w/api", pane: "/w/api/" }), false);
  assert.equal(splits({ launch: "/w/api", pane: null }), false);
  assert.equal(splits({ launch: null, pane: "/w" }), false);
});

test("splits never on a space that lives on another machine", () => {
  assert.equal(splits({ launch: "/w/api", pane: "/w", machine: "vps" }), false);
});

test("variants gives an app one row, or a second pane row when the folders differ", () => {
  assert.deepEqual(variants(GHOSTTY, { launch: "/w/api", pane: "/w/api" }), [GHOSTTY]);
  assert.deepEqual(variants(GHOSTTY, { launch: "/w/api", pane: "/w" }), [GHOSTTY, { ...GHOSTTY, pane: true }]);
});

test("targetDir is the space's folder for a plain action and the pane's for a pane action", () => {
  const at = { launch: "/w/api", pane: "/w" };
  assert.equal(targetDir(GHOSTTY, at), "/w/api");
  assert.equal(targetDir({ ...GHOSTTY, pane: true }, at), "/w");
});

test("targetDir falls back to the space's folder when a pane action has no pane folder", () => {
  assert.equal(targetDir({ ...GHOSTTY, pane: true }, { launch: "/w/api", pane: null }), "/w/api");
});

test("label marks the pane variant", () => {
  assert.equal(label({ name: "VS Code" }), "VS Code");
  assert.equal(label({ name: "VS Code", pane: true }), "VS Code (pane)");
});

test("folderName is the last part of a path", () => {
  assert.equal(folderName("/Users/me/gitprojects/vizion/vizion-api"), "vizion-api");
  assert.equal(folderName("/Users/me/gitprojects/vizion/"), "vizion");
  assert.equal(folderName("/"), "/");
  assert.equal(folderName(null), "");
});

test("menuSize fits the submenu beside the Terminal row", () => {
  // 3 terminals, no pane rows: main card 4 rows (147), submenu 2 rows down with 3 rows (62 + 93 + 12 = 167), 8px around.
  assert.deepEqual(menuSize(3, false), { width: 490, height: 183, subTop: 62 });
});

test("menuSize doubles the app rows when pane rows show", () => {
  // main card 6 rows (209); submenu 4 rows down with 6 rows (124 + 186 + 12 = 322), 8px around.
  assert.deepEqual(menuSize(3, true), { width: 490, height: 338, subTop: 124 });
});

test("menuSize is never shorter than the main card", () => {
  assert.equal(menuSize(0, false).height, 147 + 16);
});
