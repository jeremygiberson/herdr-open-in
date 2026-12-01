// The dropdown of the tab bar's "open in" button: Finder, VS Code, a Terminal submenu of the
// terminal apps installed here, and Copy path. Choosing one runs it and makes it the button's action.
// Apps open the active space's folder; while the focused pane is somewhere else, each app has a
// second "(pane)" row that opens the pane's folder.
import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, exec, home, appHome, props, closeOverlay, shared, setShared } from "herdr";
import { candidates, installed, splits, variants, targetDir, label, folderName, menuSize, MAIN_W, SUB_W, GAP, PAD, ROW } from "./open-in-logic.js";
import { perform, where, actionIcon, LAST, APPS, COPY } from "./open-in-ui.js";

const MAIN = [{ id: "finder", name: "Finder" }, { id: "vscode", name: "VS Code" }];

export default class OpenIn extends View {
  init(_props, cx) {
    this.apps = shared(APPS) ?? [];
    this.checked = this.apps.length > 0;
    this.sub = false;
    cx.spawn(async cx => {
      try {
        const places = candidates(home()).map(c => c.path);
        this.apps = installed((await exec("ls", ["-d", ...places])).stdout, home());
        if (JSON.stringify(this.apps) !== JSON.stringify(shared(APPS))) setShared(APPS, this.apps);
      }
      catch { /* keep what was found last time */ }
      this.checked = true;
      cx.notify();
      // An app that turned up since last time has no cached icon yet: draw it once.
      try {
        const dir = `${appHome()}/mods/open-in`;
        const have = (await exec("ls", [`${dir}/icons`])).stdout.split("\n");
        const missing = this.apps.filter(a => !have.includes(`${a.id}.png`));
        if (missing.length) await exec("mkdir", ["-p", `${dir}/icons`]);
        for (const a of missing) await exec("osascript", ["-l", "JavaScript", `${dir}/app-icon.jxa`, a.app, `${dir}/icons/${a.id}.png`]);
        if (missing.length) cx.notify();
      }
      catch { /* a missing icon is only a blank square */ }
    });
  }

  // Runs it, remembers it for the button, then closes: a closed popup's tasks are cancelled,
  // so closing first could drop the launch.
  choose(action, cx) {
    const at = props()?.at ?? where();
    cx.spawn(async cx => {
      if (await perform(action, at, cx)) setShared(LAST, action);
      closeOverlay(props()?.overlay);
    });
  }

  render() {
    const t = theme();
    const at = props()?.at ?? where();
    const stop = (_e, cx) => cx.stop_propagation();
    const card = (id, width) => v_flex().id(id).w(width).flex_none().p(5).bg(t.popover).border(1).border_color(t.border).rounded(8).shadow_md()
      .text_size(12.8).on_mouse_down("left", stop);
    const row = (id, icon, name, enabled, hint = "") => h_flex().id(id).h(ROW).px(9).gap(10).rounded(7).items_center().flex_none()
      .text_color(enabled ? t.foreground : t.dim).when(enabled, el => el.hover(s => s.bg(t.selected)))
      .child(div().w(16).flex().justify_center().child(icon)).child(div().flex_1().min_w(0).truncate().child(name))
      .child(div().max_w(96).truncate().text_size(11).text_color(t.dim).child(hint));
    const split = splits(at);
    // One row per app, or two while the focused pane is elsewhere: then each says which folder it opens.
    const appRows = a => variants(a, at).map(v => {
      const enabled = Boolean(v.app) && !at.machine;
      const hint = at.machine ? "local only" : !v.app ? (this.checked ? "not installed" : "") : split ? folderName(targetDir(v, at)) : "";
      return row(`app-${v.id}${v.pane ? "-pane" : ""}`, actionIcon(v, t), label(v), enabled, hint)
        .on_click((_e, cx) => { if (enabled) this.choose({ id: v.id, name: v.name, app: v.app, ...(v.pane ? { pane: true } : {}) }, cx); });
    });
    const terminals = this.apps.filter(a => a.group === "terminal");
    const main = card("open-in-main", MAIN_W)
      .children(MAIN.flatMap(m => appRows(this.apps.find(a => a.id === m.id) ?? m)))
      .child(row("terminals", actionIcon({ id: "terminal" }, t), "Terminal", true)
        .when(this.sub, el => el.bg(t.selected))
        .on_hover((hovered, cx) => { if (hovered && !this.sub) { this.sub = true; cx.notify(); } })
        .on_click((_e, cx) => { this.sub = !this.sub; cx.notify(); })
        .child(svg("mods/open-in/chevron-right.svg").size(13).text_color(t.muted)))
      .child(div().h(1).mx(4).my(5).bg(t.border))
      .child(row("copy", actionIcon(COPY, t), "Copy path", Boolean(at.copy))
        .on_click((_e, cx) => { if (at.copy) this.choose(COPY, cx); }));
    // The submenu's first row lines up with the Terminal row.
    const sub = card("open-in-terminals", SUB_W).mt(menuSize(terminals.length, split).subTop)
      .children(terminals.flatMap(appRows))
      .when(terminals.length === 0, el => el.child(div().px(9).py(7).text_color(t.dim).child(this.checked ? "No terminal apps found" : "Checking…")));
    // Unframed, so the gaps around the two cards are the popup's own: a press there closes it.
    return h_flex().id("open-in").size_full().p(PAD).gap(GAP).items_start().justify_end()
      .on_mouse_down("left", () => closeOverlay(props()?.overlay))
      .when(this.sub, el => el.child(sub))
      .child(main);
  }
}
