// The "open in" split button and what its actions do. Used by mods/open-in (the dropdown)
// and by mods/my-tabs (the button in the tab bar), which keeps an identical copy:
// mods can't import across folders.
import { div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, focused, exec, notify, home, shared, openOverlay } from "herdr";
import { openArgs, copyPath, iconPath, splits, targetDir, label, menuSize, PAD } from "./open-in-logic.js";

/** shared(): the action chosen last, `{ id, name, app, pane? }` or `COPY`. The button repeats it. */
export const LAST = "open-in.last";
/** shared(): the installed apps the dropdown found last time, shown at once while it checks again. */
export const APPS = "open-in.apps";
export const COPY = { id: "copy", name: "Copy path" };
const DEFAULT = { id: "vscode", name: "VS Code", app: "/Applications/Visual Studio Code.app" };

/** Where the actions point now. `launch`: the active space's folder (Finder, VS Code, terminals).
 *  `pane`: the focused pane's folder, for the "(pane)" variants shown when it differs.
 *  `copy`: the focused pane's folder, else the shown tab's, else the space's. */
export function where() {
  const space = spaces().find(s => s.active);
  const tab = space?.tabs?.find(t => t.active);
  const inTab = panes().filter(p => p.tab === tab?.id);
  const folder = space ? space.folder || (space.machine ? null : home()) : null;
  const pane = focused()?.cwd ?? inTab.find(p => p.focused)?.cwd ?? null;
  return {
    launch: folder,
    pane,
    copy: copyPath({ focused: pane, tab: inTab.find(p => p.cwd)?.cwd, space: folder }),
    machine: space?.machine ?? null,
  };
}

/** Runs an action against `at` (from where()). Resolves true if it worked; a failure posts a toast. */
export async function perform(action, at, cx) {
  try {
    if (action.id === COPY.id) {
      if (!at.copy) throw new Error("Nothing here has a folder yet.");
      cx.write_to_clipboard(at.copy);
      notify({ title: "Path copied", body: at.copy, timeout: 2500 });
      return true;
    }
    if (at.machine) throw new Error(`This space is on ${at.machine}; apps open folders on this computer only.`);
    const dir = targetDir(action, at);
    if (!dir) throw new Error("The space has no folder yet.");
    const r = await exec("open", openArgs(action, dir));
    if (r.code !== 0) throw new Error(r.stderr.trim() || `open exited with ${r.code}`);
    return true;
  }
  catch (e) {
    notify({ title: action.id === COPY.id ? "Could not copy the path" : `Could not open ${label(action)}`, body: String(e?.message ?? e), level: "error" });
    return false;
  }
}

/** An action's icon: the app's own, or the copy glyph. */
export function actionIcon(action, t, size = 16) {
  return action.id === COPY.id ? svg("mods/open-in/copy.svg").size(size - 2).text_color(t.muted) : image(iconPath(action.id)).size(size);
}

let anchor = null; // the chevron's box at its last press: the dropdown opens under it

/** The split button for the tab bar: the icon repeats the last action, the chevron opens the dropdown. */
export function openInButton(t) {
  const last = shared(LAST) ?? DEFAULT;
  const part = id => div().id(id).h_full().flex().items_center().justify_center().hover(s => s.bg(t.hover));
  return h_flex().id("open-in").h(26).flex_none().items_center().rounded(6).border(1).border_color(t.border).overflow_hidden()
    .child(part("open-in-run").px(6).tooltip(last.id === COPY.id ? "Copy path" : `Open in ${label(last)}`)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { const at = where(); cx.spawn(cx => perform(last, at, cx)); })
      .child(actionIcon(last, t)))
    .child(div().w(1).h_full().bg(t.border))
    .child(part("open-in-more").w(18).text_color(t.dim)
      .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); anchor = e.bounds ?? null; })
      .on_click(() => {
        const at = where();
        const { width, height } = menuSize((shared(APPS) ?? []).filter(a => a.group === "terminal").length || 10, splits(at));
        openOverlay({
          mod: "open-in", kind: "popup", frame: "none", width, height, props: { at },
          ...(anchor ? { at: { x: anchor.x + anchor.width + 1 + PAD - width, y: anchor.y + anchor.height + 6 - PAD } } : {}),
        });
      })
      .child(svg("mods/open-in/chevron-down.svg").size(12)));
}
