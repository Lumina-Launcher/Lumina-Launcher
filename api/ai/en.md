# Lumina API 1 · AI developer manual

> **In development. APIs and behavior may change.** Check `ctx.app.features` in the target launcher before using a capability.

Build an installable community extension. Identify the player action, data source, authorization and acceptance criteria first. Preserve existing edits, assets, behavior and stable IDs. For a new project, start from the closest example. Paths below are relative to the public repository root.

### For a complete redesign

1. Start with `ui.scene`. Merge `{"pages":["home","mods","modSearch","settings"],"window":"custom"}` into `contributes`, adjusting the route list. Render each selected route using `ctx.app.page`. Handle `community` for standalone launches. A dedicated tab is optional. Players can apply the whole interface or choose individual pages.
2. A custom window requires `frame` on every scene. Place native close, transparent drag and optional minimize areas with `scene.windowControl`. Arrange tabs using `ctx.navigation.items()` and `ctx.navigation.open(id)`.
3. Keep behavior when moving controls with `scene.account`, `scene.part` and `scene.rail`. Declare shortcut changes in `contributes.bindings`. Use `appearance` alone to style native surfaces and backgrounds.
4. Declare tools in `contributes.entries`. Read them with `ctx.navigation.entries()` for custom menus. Pass `wallpaper: true` to `ui.scene` to keep the current wallpaper.
5. Integrate downloads and details separately. Use `ctx.versions`, submit with `ctx.install` and declare `contentDetail` for project pages.
6. Grant permissions on first installation. Only an update expanding permissions, websites, game servers or privileged access needs another prompt. Granted actions execute directly on real clicks. Lumina handles sign-in and file selection. You can omit extension management entirely. If your design includes it, call `ctx.native.dialog("community")` on click. See `#layout/integration`.

## 1　Resolve the contract

1. Use `api/ai/index.json` to select sections and examples. Load only what the task needs.
2. Query the CLI below. Each result lists parameter order, types and optionality in `params`, return semantics in `result`, failure codes in `errors` and useful lookup names in `related`. A method with `gesture: true` requires an actual `action` event.
3. Use `types` for fields. `optional: true` allows omission. A union with `null` accepts null. Consult `api/sdk/lumina.d.ts`, `scene.d.ts`, `appearance.d.ts` and `motion.d.ts`. `api/reference/contract.json` provides API 1 vocabulary and limits. Method files store strings in zh-CN, zh-TW, en order.
4. Compose missing helpers from published primitives. If a host capability is missing, explain the limit. Never invent permissions, calls or type declarations to simulate support.

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang en --json
node api/sdk/cli.mjs types LuminaAppearance --lang en --json
node api/sdk/cli.mjs docs scene.sample --lang en --json
node api/sdk/cli.mjs docs kit.curve --lang en --json
node api/sdk/cli.mjs types LuminaStatus --lang en --json
```

## 2　Pick a starting point

| Goal | Project or entry |
| --- | --- |
| Portal coordinates | `hello` draws two islands with `ui.scene`. Find the math in `main.js` and the layout and animation in `lib/portal.js` |
| Forms with no permissions | Start from `blank` and return `ui.page`. See the minimal example below |
| Native themes and replacement pages | `seaglass` keeps the native layout. `horizon` lists four routes in `contributes.pages`. Start standalone scenes with `studio-native` |
| Search, paging, staggered rows | `workbench` with `widgetKit` for controls and `timelineKit` for animations |
| Motion Desk | `motion-lab` edits duration, stagger and easing for instance lists, quick menus and notifications. Scrub frame by frame and copy native JS |
| Daylight | `orbit` previews day, night and moon phases. Pick a time for a screenshot and copy the `/time set` command |
| Native accents, corners and rail placement | `appearance`, applied by the player in the manager |
| Instances, content and materials | `instance-kit` or `materials` |
| Player counts, news and direct join | `server`, distinguish game addresses from HTTPS origins |
| Friends, DMs, rooms and invites | `social`, service protocol and local tests in `api/examples/social-service/README.md` |

Use native Slint by default. Only opt into `ui.webview2` on an explicit author request, provide a non-empty `style.css` and consult `api/sdk/designs.d.ts`. This standalone-only renderer excludes `ui.scene`. The browser preview uses simulated data.

### Choose the integration

- Use `api: 1`. Declarative packages provide `appearance`, `contributes.layout`, `contributes.bindings` or any combination. Omit `main.js`, `lib/`, `refreshMs` and the packed `main` field. Empty or whitespace-only scripts fail.
- Native themes need only the `appearance` permission. Keep layout, data and interactions. Shortcuts alone can use `permissions: []`. Both `self` and `entry:<id>` require a script.
- Implement `main(ctx)` for standalone pages. Use `ui.page` for forms or `ui.scene` for full pages. Overrides require `ui.scene`, `main.js` and `contributes.pages`. Include `home` explicitly for Home. Opt into full-window rendering separately with `contributes.window`.
- Use `ctx.app.features` for capabilities and `ctx.has` for grants. Players may install and apply everything or enable first and select individual changes.

### Edit individual native controls

Use `nativeLayout` for static changes without scripts or permissions. Merge these fields to hide the Home camera, put Mods first and add Settings at the end.

```json
{
  "permissions": [],
  "contributes": {
    "layout": {
      "hide": ["home.camera"],
      "rows": { "home.tools": ["home.mods", "*", "page:settings"] }
    }
  }
}
```

- Read `layout.hide`, `layout.rows` and `layout.pages` in `api/reference/contract.json`. Provide hide or rows or both. Never pass an empty value. Use 1–12 distinct items per group. Native keys belong to one group. `*` inserts remaining defaults in place. Without it, unlisted items disappear. hide wins.
- Use `page:<id>` for the selected page or `entry:<id>` for a declared local tool with `main.js`. Native labels stay localized. Different extensions can own different hidden targets or rows. These edits apply only on native surfaces.
- Only scripted packages may specify `contributes.tab`. Use true for a dedicated tab and false to omit it. The default adds a tab only when a scripted package declares none of pages, bindings, layout or entries. `ctx.navigation.items()` follows tab choices independently of native layout visibility, order and temporary tools.
- When `instance.menu` opens a local tool on a valid target with `instances.read`, the `entry` event may carry `instanceId`. Validate it and use `ctx.instances.at(instanceId)` without switching or gaining action privileges. Other entries may only have id.

### Native styling and scenes

Read `api/sdk/appearance.d.ts` and `api/types/appearance.json`. Look up `LuminaAppearance`, `LuminaPageRoute`, `LuminaMaterialStyle` and `LuminaBindings`. Set at least one field per object. Omit unused fields.

| Feature | Implementation |
| --- | --- |
| `nativeAppearance` | Set `background.source` to `user` for a host-selected image or `package` with a root `wallpaper.png`. Separate budget of 4 MiB, 4096 per side, 8388608 pixels total. Keep Base64, paths and URLs out of the source manifest |
| `material` and `parts` | Apply `normal → selected → focus → hover → pressed → disabled` field by field. Use `palette` and `appearance.pages` for color and per-page overrides. Lower `range` for thinner edges and `blur` for a clear center. Use `protection` for text |
| `motionGraph` · `wallpaperMotion` · `spriteSheets` | `appearance.motion` requires `appearance.background`. See the graph and sprites below |
| `independentBindings` · `nativeShortcuts` | `contributes.bindings` accepts `context` and `middle` by role, plus `activate` on instances and versions. See `LuminaBindings` |
| `extensionEntries` | Tool entries are independent of shortcuts. See Tool entries and local libraries below. |
| `libraryMount` | Call `lumina.mount` at top level to initialize listeners before dispatch. |
| `sceneWallpaper` | The host draws the wallpaper behind a scene on request. |
| `instanceRail` | `appearance.instanceRail` defaults to click to expand, then hover a row for actions. Hover expansion of the entire rail is opt-in |
| `customWindow` · `navigationItems` | Rebuild the title bar and navigation with `contributes.window`, `scene.windowControl` and `ctx.navigation.items()`. |
| `pageOverrides` | Pick distinct routes from `LuminaPageRoute` for a non-empty `contributes.pages`. Dispatch by `ctx.app.page`, `community` for standalone |
| `pageProviders` | Install and apply activates the interface as a whole. Install and enable only keeps the current UI. Later, choose one page, one shortcut or the theme, apply all pages or shortcuts, or apply the full interface |
| `sceneBackdrop` | `backdrop` on boxes, buttons, accounts and native controls. Transparent fill by default, 24 layers maximum. Samples lower backgrounds, images and solid rectangles including rounded ones. No pixel access |
| `nativeParts` | Relocate native controls with `scene.account` or `scene.part` to preserve menus and bindings. See the example below |
| `hostImages` | `scene.account` draws an avatar and includes the account name when space allows. `scene.instanceIcon` also requires `instances.read`. No rotation or account data access |
| `portableRail` | One `scene.rail(x,y,height)` per scene, height ≥160, native width 52 or 264. Requires `ui.scene`, `instances.read` and `instances.select`. Click to expand then hover for Mods, Settings or Folder. No Delete action. Whole-rail hover is opt-in. No panel nesting |
| `scenePopovers` | Keep the anchor and children from `scene.popover` together. At most 12 groups of 1–32 children. No nesting or rails. Lumina controls timing and position. The anchor emits no action. Buttons retain normal permission checks |
| `sceneCollections` | Use `scene.collection` for selection and reordering. Return the updated list after each event. |
| `sceneScroll` | Use `scene.scroll` for mixed content and controls. Slint handles the wheel and keyboard without sending events by default. |
| `sceneGestures` | Up to 32 `scene.zone` layers with `alt` and `triggers`. `click` and `double` are exclusive. Use `gesture` for state and views. Use visible buttons for `action`. Method metadata `gesture: true` requires an `action` event |

### Native services and minimal permissions

| Feature | Grants and calls |
| --- | --- |
| `changeEvents` | Use `ctx.observe` on every render. Check the read permission for each topic. |
| `nativeViews` | On click choose `ctx.native.open(page)` for a built-in tool or `ctx.native.dialog(kind)` for a preset dialog. Use `ctx.navigate` for normal navigation |
| `instanceDetails` | Add `instances.details` to `instances.read`. Only `ctx.instances.current()` adds nullable `lastPlayed` and `loaderVersion` plus `notes` and `homeMessage` |
| `nativeActions` | On click, call `ctx.instances.openFolder(kind)` with `instances.read` and `instances.openFolder`. `root`, `screenshots`, `mods`, `config`, `saves`, `logs`, `shaderpacks`, `resourcepacks` |
| `contentPages` · `modBatch` | Use `content.read` for pagination. Batch enablement also requires `mods.toggle` and a click. |
| `modMetadata` and `modToggle` | Use `content.read` for `await ctx.mods.list()`. Cached fields are optional. Fall back to the filename. Add `mods.toggle` for `ctx.mods.setEnabled(nameOrNames, enabled)` on click. Keep the full current filename. Refresh on change |
| `gamePreferences` | Use `settings.read` for `ctx.settings.get()`. With `settings.write` save one value or a group with `patch`. |
| `officialExtensions` | `extensions.read` allows `ctx.extensions.official()` to list official IDs, names and installation status |
| `officialActions` | Call `ctx.extensions.open(id)` with `extensions.read` on click for blueprints, wardrobe or terrain. It follows the selected replacement. |

All `LuminaSettings` fields are present. `setWallpaperFps` and `setInstanceRailCentered` control the launcher. Use `setXxx(value)` for `accessibilityEnabled`, `gameSystemLanguage`, `monochromeLogo`, `disableNarratorHotkey`, `showSplash`, `skipOnboarding`, `toggleSprint`, `toggleSneak` and `mouseSide`. True `showSplash` displays splash text. `mouseSide` is 0/1/2 for F5, mouse 4 or mouse 5, with F5 as fallback. Accessibility presets including FOV apply on first launch of unplayed and uninitialized instances when the game version supports them. They can be saved while disabled.

### Optional authoring tools

- Read `projects` in `api/ai/index.json` for the template directory, script order, images and permissions. Resolve directories from `api/`. Copy complete templates with `new`. When reusing one function, check its library and asset references.
- Use `studio-native` for a bottom dock and instance switcher. Use `horizon` for home, mods, modSearch and settings. Read `ctx.app.page` on entry and use `ctx.router` for internal navigation. Query the catalog only on search, paging or explicit refresh.
- The browser workshop at `api/tools/glass/` samples a fixed background and exports `glass.png` and layer code. Keep its browser code outside extensions. Place the PNG in `assets/`, paint it with `scene.image` and use a labeled `scene.button` for input. Regenerate when the position, size or background changes.
- Export extension packages the visible crop, glass and a native script in .lumina.json. It uses `ui.scene`, `instances.read` and `game.launch`. Require a click and an unchanged selection before launch. Crop the background and glass as one group. Custom backgrounds do not inherit the SDK’s MIT license.
- The `appearance` example exports six style fields. Put the object under `appearance` in the manifest, request the matching permission and repack. Players apply the installed style in Manage. Drafts cannot directly edit the host.

## 3　Scripted projects and events

Use Node.js 22.13+. Keep the source manifest separate from the plain JavaScript entry point. Run `node api/sdk/cli.mjs new my-tool blank` for a new project. Replace author, ID, name, version and permissions. Use only defined manifest fields.

Save the two blocks below as `my-tool/lumina.json` and `my-tool/main.js`. This form takes two Overworld integers and needs no permissions. Enter `-9 80` and press Enter to get the Nether block `-2 / 10`. The full `hello` template handles decimals, both directions, pasted XYZ lines and Java Edition location text. If you keep this scene’s PNGs in `assets/`, keep `ui.scene` in the manifest.

```json
{"api":1,"id":"garden.portal","version":"0.1.0","author":"Garden","name":{"zh-CN":"下界落点","zh-TW":"地獄落點","en":"Nether block"},"permissions":[]}
```

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, form, state } = ctx;
  if (event.id === "coords" || event.id === "convert") {
    const pair = (form.coords ?? "").trim().split(/\s+/);
    const valid = pair.length === 2 && pair.every(n => /^-?\d{1,8}$/.test(n));
    state.block = valid ? pair.map(n => Math.floor(Number(n) / 8)) : null;
  }
  const button = ctx.t({ "zh-CN": "换算", "zh-TW": "換算", en: "Convert" });
  const hint = ctx.t({ "zh-CN": "主世界整数", "zh-TW": "主世界整數", en: "Overworld integers" });
  return ui.page(ctx.extension.name, [
    ui.row(ui.span(ui.input("coords", "X Z"), 3), ui.button("convert", button, "primary")),
    state.block
      ? ui.metric("X  /  Z", state.block.join("  /  "), "accent")
      : ui.text(hint + "   ·   -9 80", state.block === null ? "warning" : "muted")
  ]);
}
```

- Files under `lib/*.js` are bundled in filename order before `main.js`. The script runs fresh for each event. Register libraries and handlers at top level. Read and write data inside `main(ctx)`. For async work use `async function main(ctx)` and `await`. Return one view.
- Run generic listeners, then `action:id`, `gesture:id`, `entry:id`, `collection:id` or `scroll:id`, then `main`. A visit starts with `open`, an environment change sends `context` and manual refresh sends `refresh`. Only visible pages with `refreshMs` receive `tick`.
- Read drafts from `ctx.form[id]`. Omit an input value to retain the draft. Pass an empty string to clear it after success. Toggles and sliders send `event.value`. Map list controls to stable data IDs at render time. Recheck the ID on action to avoid acting on a reordered row.
- `ctx.state` is a JSON object for the current visit. It is discarded when leaving. Reserve `$routes` for the router. Use `ctx.storage` with storage permission for preferences. Disabling preserves storage. Installing a changed package clears it. Never persist credentials or chat tokens.
- Supply zh-CN, zh-TW and en with `ctx.t`. A manifest name or description may be a string or an object with all three languages. Themes are light, dark and oled. Window dimensions are logical pixels.

## 4　Compose UI and custom libraries

- `ui.page` accepts up to 80 rows of 1–4 cells. Use `ui.row` and `ui.span`. Avoid building internal render objects. Control IDs must be unique across the view. Use 1–64 characters, beginning with an ASCII letter. Remaining characters may also include digits, dots, underscores, hyphens and colons. Avoid constructor and prototype.
- Minimum, default and wide windows measure 820 × 480, 900 × 560 and 1080 × 680. Themes and `contributes.window: "custom"` use full dimensions. Default scenes and WebView2 already exclude 38 from `ctx.window.height`, yielding 442, 522 and 642. Never subtract `insetTop` again.
- `ui.scene` requires its namesake permission. Size the layout from `ctx.window`. Canvas width 320–1920 and height 200–1200. Up to 192 layers and 64 inputs. Paths allow 192 commands each and 2048 per scene. Place PNG files in `assets/` and reference the filename stem.
- Animate translation, scale and opacity with keyframes. Rotate shapes and images only. Use `scene.sample` to turn a custom curve into finite keyframes. Allow 64 frames per layer, 768 total. Timestamps must increase strictly within 0–10000 ms. Change `play` to replay. Keep the last frame usable under reduced motion.
- Create a library with `node api/sdk/cli.mjs lib my-tool greeting`. A `lumina.define` factory returns an API synchronously on first `lumina.use`. Use `lumina.register/call` for commands and `lumina.on/emit` for messages within this event. Libraries share project permissions and resource limits. They cannot grant host access.
- When `library` is non-null, run `node api/sdk/cli.mjs add my-tool color` first, replacing color with that field. The six optional kits are curve, layout, color, data, timeline and widget. Check existing files to avoid duplicate registration.

### Move native controls

Keep the control’s role when moving or reshaping it. Declare `["ui.scene", "instances.read", "instances.select"]` for this `main.js` example. The account alone needs only `ui.scene`. Omit controls when a submenu is closed and add them when open. The anchored menu and context binding follow the account.

```js
function main(ctx) {
  const account = ctx.t({ "zh-CN": "账号菜单", "zh-TW": "帳號選單", en: "Account menu" });
  const controls = ctx.instances.list().slice(0, 4).map((item, i) =>
    scene.part("instance", 28, 96 + 58 * i, 400, 50, {
      instanceId: item.id, radius: 14, color: "#F5FBFF", fill: "#204156"
    }));
  return ui.scene([
    scene.account(28, 26, 208, 46, { alt: account, radius: 23, color: "#F5FBFF", fill: "#193447" }),
    controls
  ], { width: 456, height: 350, background: "#11293B" });
}
```

- Limit `scene.account`, `scene.rail` and `scene.part` to 32 combined. No script events, ID, triggers or rotation. For account or part, `enabled: false` is display only. The rail accepts no options. `scene.instanceIcon` always displays an icon without actions.
- Read `permissionsByTarget`. `instance` needs a valid `instanceId` plus both instance grants above. `version` requires `instances.read`. `launch` requires `game.launch`. `logo`, `account` and `statusBar` need no extra grants.
- `scene.part("camera", …)` also needs `instances.read` and `instances.openFolder`. Click opens the selected instance’s screenshots folder. No extra binding.
- Set `content` to `auto`, `icon`, `label` or `custom`. For custom content give a nonblank `alt` and match the visible artwork to the hit area. Native actions inherit `contributes.bindings`. Keep overlapping `scene.zone` layers clear of these controls.

### Right-click the account for a third-party wardrobe

Merge this into a standalone `ui.scene` project. Choose Install and apply or assign Skins & capes and the account shortcut separately. Only `ui.scene` is required. No official wardrobe installation is needed.

```json
{"permissions":["ui.scene"],"contributes":{"pages":["wardrobe"],"bindings":{"account":{"context":"wardrobe"}}}}
```

Account right-click is unassigned by default. Choosing a page adds no shortcut. Enable `contributes.bindings.account.context` with target `wardrobe` to use the selected wardrobe. Keep `scene.account` when moving or nesting it inside `scene.popover`. Disabled or `default` bindings have no destination.

`blueprints` and `terrain` can also be replaced independently. `ctx.navigate` and `ctx.extensions.open` follow the selected page. `ctx.native.open` requires the official module. A missing required module or account yields `unavailable` without redirecting.

### Hover panels and inline expansion

Start with `blank` and grant `ui.scene`. Draw a visible anchor before the matching hit area. `options.width` and `height` size the panel. Child coordinates start at its top left. For click-to-expand, replace the side menu’s settings with `trigger: "click", placement: "inline"`.

```js
function main(ctx) {
  const text = ctx.t({ "zh-CN": "设置", "zh-TW": "設定", en: "Settings" });
  if (ctx.event.type === "action" && ctx.event.id === "prefs") ctx.navigate("settings");
  return ui.scene([
    scene.box(24, 28, 160, 44, { radius: 12, fill: "#244C60" }),
    scene.text(text, 40, 28, 128, 44, { color: "#FFFFFF" }),
    scene.popover("panel", 24, 28, 160, 44, {
      alt: text, width: 164, height: 60, trigger: "hover", placement: "right",
      layers: [scene.button("prefs", text, 10, 10, 144, 40)]
    }),
    scene.text("Minecraft", 24, 88, 160, 32, { color: "#F0FCFF" })
  ], { width: 416, height: 220, background: "#132C3C" });
}
```

`hover` also accepts click and keyboard activation. `context` opens on right-button release. Dismiss with Esc, outside click or navigation. Provide nonblank `alt`. Keep panel IDs distinct from control IDs. See `actionsFor` in `api/examples/horizon/main.js`.

### Custom frame and navigation

Merge the manifest fields and use this entry point. Every standalone or replacement scene in a custom window requires `frame`. Omit it in normal windows. Supply 2–8 disjoint rectangles inside the canvas. Use one close and at most one minimize, each 24–128 on both axes. Add at least one transparent move area of 48 × 16 or larger. Use `glyph: "none"` and a clear fill over custom artwork. The host handles these controls above the scene without script callbacks.

```json
{"permissions":["ui.scene"],"contributes":{"window":"custom"}}
```

```js
function main(ctx) {
  const { width, height } = ctx.window;
  const tabs = ctx.navigation.items().filter(tab => tab.kind === "core");
  if (ctx.event.type === "action") {
    const tab = tabs.find(tab => "nav." + tab.id === ctx.event.id);
    if (tab) ctx.navigation.open(tab.id);
  }
  const frame = [
    scene.windowControl("move", 16, 8, width - 128, 40),
    scene.windowControl("minimize", width - 102, 10, 36, 36),
    scene.windowControl("close", width - 56, 10, 36, 36, {
      radius: 18, fill: "#FFFFFF14", hover: "#C3424E"
    })
  ];
  return ui.scene([
    scene.text("Lumina", 30, 8, 150, 40, { color: "#D7EBED" }),
    scene.account(24, 72, 184, 44, { color: "#FFFFFF" }),
    ...tabs.map((tab, i) => scene.button("nav." + tab.id, tab.label,
      24, 140 + 56 * i, 184, 46, { radius: 16, color: "#FFFFFF",
        fill: tab.active ? "#327669" : "#244851" }))
  ], { width, height, frame, wallpaper: true, background: "#102F39" });
}
```

`ctx.navigation.items()` returns an ordered snapshot with `active` and `folded` flags. `extensions.read` adds installed official tools and community tabs. `community.<id>` can exceed the 64-character control ID limit. Map a short action key to the full ID in `state`. Recheck the snapshot on click and pass the complete ID to `ctx.navigation.open`. The `create` tab opens Blueprints. `ctx.navigate("create")` creates an instance.

`wallpaper` defaults to false. When true, transparent areas show the player’s active wallpaper and motion, with `background` as fallback. Requires only `ui.scene`. Scripts cannot determine availability or read pixels or paths. Preview uses a mock PNG or the package’s own wallpaper.

### Tool entries and local libraries

Merge these fields into a manifest with `main.js`. Entries require no permission. Open them from community management, an applied shortcut or a custom button. Middle-click can target only declared entries in this package. For a management button, call `ctx.native.dialog("community")` on click.

```json
{"contributes":{"entries":[{"id":"packs","title":{"zh-CN":"资源包","zh-TW":"資源包","en":"Resource packs"}}],"bindings":{"version":{"middle":"entry:packs"}}}}
```

Use 1–8 distinct IDs per package matching `^[a-z][a-z0-9_-]{0,31}$`. Supply one title or all three translations, each 1–36 characters. Put this library in `lib/tools.js`. Test `lumina.use("garden.tools").active("packs")` in `main` to choose the tool view. Reading resource pack files requires `content.read` separately.

```js
lumina.mount("garden.tools");
lumina.define("garden.tools", ctx => {
  lumina.on("entry", event => { ctx.state.tab = event.id });
  /** @param {string} id */
  const active = id => ctx.state.tab === id;
  lumina.register("garden.active", active);
  return { active };
});
```

- Call `lumina.mount` at script top level, even before `define`. Pass 1–128 distinct names. After all declarations, libraries initialize in first-request order on each run. Use `use` for dependencies. Calling `mount` in callbacks, factories or `main` raises `invalid_registration`.
- Read-only events run `entry`, then `entry:<id>` and `main`. Update state or local routes. Only the host can supply the optional instance ID. Use a separate button click for privileged actions.
- `ctx.navigation.entries()` returns a read-only array of `{extension,name,id,title}` from this package by default. Listing or opening other packages needs `extensions.read`. Subscribe with `ctx.observe("navigation")`. Recheck both IDs on an `action` before calling `ctx.navigation.openEntry(extension,id)`. Preview runs only this package.

For optional type hints, augment global interfaces in `project.d.ts` at the project root. Keep it out of `lib/` and the package. Never import it at runtime.

```ts
interface LuminaLibraries {
  "garden.tools": { active(id: string): boolean }
}
interface LuminaCommands {
  "garden.active": (id: string) => boolean
}
```

### Scroll tasks under a fixed heading

Use `ui.scene` and `tasks.read`. Only the rows scroll. Keep the region ID stable across `tasks` updates. Provide at least one child even when the list is empty.

```js
function main(ctx) {
  ctx.observe("tasks");
  const jobs = ctx.tasks.list();
  const layers = jobs.map((job, i) => scene.text(
    job.title + "  ·  " + (job.percent == null ? job.status : job.percent + "%"),
    8, i * 44, 724, 40
  ));
  if (!jobs.length) layers.push(scene.text("No tasks", 8, 0, 724, 40));
  return ui.scene([
    scene.text("Tasks · " + jobs.length, 24, 10, 740, 36, { size: 22 }),
    scene.scroll("jobs", 24, 54, 752, 330, {
      contentHeight: Math.max(330, layers.length * 44), layers
    })
  ], { width: 800, height: 400 });
}
```

- Viewports range from 24 × 20 to the scene size. Content starts at the viewport size and can reach 8192 × 16384. Width defaults to viewport width. Allow 1–128 children per region, 8 regions and 192 total layers including anchors. Root origins stay within ±1920, ±1200. Keep children together in order, fully inside the content box at nonnegative local coordinates. Exclude scroll regions, popovers and rails.
- Stable IDs retain offsets on redraw. They clamp when content shrinks. Change `startX` or `startY` only to reposition. Shift + wheel scrolls horizontally. Inner lists and documents pass the wheel to the region at an edge. Allow about 10 logical pixels on the right and bottom for overlay scrollbars.
- For position-based loading, set `notify: true`. Read remaining height with `lumina.on("scroll:jobs", (e, ctx) => { ctx.state.remaining = e.maxY - e.y })`. An event can arrive about 150 ms after the user stops scrolling. `x/y/maxX/maxY` are in scene units. Mount, restore and scripted positions send no event. A busy or closed page may miss an event. Scrolling grants no action privileges.

### Multi-select and drag to reorder

Request only `ui.scene`. Ctrl toggles, Shift selects a range and dragging from a gap selects a rectangle. With `reorder` enabled, drag the grip to move one row and preserve selection. `duration` is 0–500 ms, default 160. Respect reduced motion. Disabled rows cannot be selected or dragged directly.

```js
function main(ctx) {
  const { state, event } = ctx;
  state.ids ??= ["Oak", "Ice", "Snow"];
  state.selected ??= [];
  if (event.type === "collection" && event.id === "worlds") {
    state.selected = scene.mergeSelection(state.selected, state.ids, event.selected);
    if (event.change === "reorder") state.ids = scene.mergeOrder(state.ids, event.order);
  }
  return ui.scene([scene.collection("worlds", state.ids.map(id => ({ id, label: id })), {
    x: 20, y: 20, width: 420, height: 240, reorder: true, duration: 160,
    selection: "multiple", selected: state.selected
  })], { width: 460, height: 280 });
}
```

- Listen for `collection` or `collection:worlds`. `change` is `select`, `reorder`, `activate` or `context`. `item` may be empty for a blank start or Select all. Only reorders supply the full `order`. Even activation has no `action` privileges. Use visible buttons for effects.
- For filtered data pass current visible IDs as the second `mergeSelection` argument. Give the control visible selected IDs only. `mergeOrder` replaces just the affected slots. Return updated rows and selection on redraw.
- Allow 1–2048 entries per list, up to 8 lists and 4096 rows per scene. Paginate long labels under the 512 KiB event output cap. Lists can go inside `scene.popover`. No rotation or `backdrop`.

### Wallpaper motion and four-cell ripples

`api/sdk/motion.d.ts` declares data structures and `api/sdk/motion.d.mts` declares authoring tools. In Node import `buildMotion`, `validateMotion` and `compileMotion` from `api/sdk/motion.mjs`. Ship only the graph in `appearance.motion`. The extension runtime runs none of these helpers, per-frame JS or video. Find operators, channels and limits under `motion` in `api/reference/contract.json`.

Layers request 1–60 FPS, default 24. Settings → Appearance → Wallpaper frame rate offers Off or 12/15/24/30/45/60, capped at 30 by default. The lower cap applies, subject to visible work. Playback pauses on focus loss, minimization and hiding. Long-hidden large images can be reclaimed. Off or reduced motion shows the wallpaper alone. Choosing a local replacement hides motion tied to a bundled image until restored.

In a copy of Seaglass, replace `assets/glimmer.png` with `api/art/ripples.png` saved as `assets/ripples.png`. Replace the whole `appearance.motion` object with the following.

```json
{
  "nodes": [
    {"id":"cell","op":"mul","args":["$t",4]},
    {"id":"fade","op":"curve","args":["$t"],"keys":[[0,0.52],[0.25,0.84],[0.5,0.6],[0.75,0.26],[1,0.52]],"ease":"smooth"}
  ],
  "layers": [
    {"id":"ripples","kind":"sprites","source":"ripples","rect":[0.235,0.735,0.15,0.06],"durationMs":2000,"fps":12,"sheet":[2,2],"size":[1,1],"channels":{"tile":"cell","opacity":"fade"}}
  ]
}
```

### Observe changes, page content and batch actions

- Renew `ctx.observe("instances", "mods")` on each visible render. Calls in libraries and the entry point merge. Empty calls do nothing. Omit a topic on the next render to drop it. No default subscription, background polling or history replay.
- `theme`, `navigation` and `requests` need no extra grant. `accounts` requires `accounts.show`. `tasks`, `settings`, `instances` and `extensions` need the corresponding `.read`. `mods` requires `content.read`. Instances include running state. Mods cover host-known changes only, without general filesystem watches. packs requires either `packs.import` or `packs.export`.
- A coalesced `{type:"change",topics:[...]}` carries read-only names. Run `lumina.on("change", fn)`, then `change:topic` listeners in topics order, then `main`. Read the affected snapshots again. No `action` privileges.
- `await ctx.content.page("worlds", {offset:0,limit:32})` and `await ctx.mods.page({query:"fabric",enabled:true})` need `content.read`. The latter adds cached titles and versions if available. One async call per page.
- `offset` is 0–16384. `limit` is 1–256, default 64. `query` matches a literal filename substring ignoring case, ≤80 characters after trimming. Omit `enabled` to include both states. Sort by lowercase then exact filename. Render `items`, use `next` for the next offset and stop at `null`. Reset offset on filter changes. Scans cover at most 16384 entries. When `truncated` is true, `total` counts scanned matches only. Small-list `list` throws `too_large` above 1024 matches or on incomplete scans.
- For `modPageMetadata` only `ctx.mods.page({metadata:true})` also needs `instances.read`. Limit 1–64, default 64, over 16384 entries yields `too_large`. Also searches titles, aliases, Mod IDs and authors. Update fields use verified local cache only. Drawing artwork needs `ui.scene + catalog.read`.
- Add `mods.toggle` to change mods. Store selection from `scene.collection`. On a visible button click, recheck instance and exact names and make one `ctx.mods.setEnabled(names, false)` call. Accept one string or 1–64 filenames totaling ≤8192 UTF-8 bytes. Keep `.jar` and `.jar.disabled` suffixes. Reject duplicates ignoring case and the disabled suffix. Submit the entire group once. Any invalid target rejects the group. Refresh on change. See `#launcher/batch` for the full workflow.

### Target any instance

For `targetInstances` grant `instances.read`. Resolve the ID from `ctx.instances.list()` on every render. Stale IDs yield `no_instance`. Names can repeat and rows can move. Store only stable IDs in `ctx.state`.

```js
async function inspectMods(ctx, id) {
  const scope = ctx.instances.at(id);
  const page = await scope.mods.page({ metadata: true, limit: 32 });
  return { instance: scope.info(), state: scope.game.state(), page };
}
```

- Also grant `content.read` for the snippet. `scope` reuses profile, memory, configure, duplicate, setJava, setMemoryMode, openFolder, game, content, mods and the export side of packs with the same signatures, additional grants and click rules. `scope.mods` excludes current, open and openVersions.
- Only `scope.open(section)` also selects and navigates. Call on click with `instances.select` for overview, instanceSettings, mods, modSearch, export or changeLoader. Skip select.
- For `modFileLocation` call `ctx.mods.reveal(name)` or `scope.mods.reveal(name)` on click with `instances.read + instances.openFolder + content.read`. Pass the exact filename from the same instance, including `.disabled`.

### Preferences, Java and memory

For `settingsPatch` call one write method per click. `ctx.settings.set(key, value)` mirrors the typed setter. Use `ctx.observe("settings", "requests")` and read back on change.

`defaultIsolation` and `isolated` save preferences without moving or merging existing directories. `verboseLogs` sets the native logging preference and cannot suppress all notifications.

```js
function saveSize(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "save") {
    ctx.settings.patch({ fullscreen: false, windowWidth: 1280, windowHeight: 720 });
  }
}
```

- Submit only changed keys from `LuminaSettingsPatch`. Empty objects, unknown keys, null, nested patches or read-only proxyMode, curseforgeAvailable, java and network reject the group. Use `settings.write` for `ctx.window.resetSize()` and `data.openFolder` alone for `ctx.settings.openDataFolder()`.
- With `javaRuntimes` and `settings.read`, `await ctx.java.list()` returns process-local IDs. `await ctx.java.choices(major)` supports 8/11/16/17/21/25. Add `java.manage` for scan, import, install(major, vendor) and cancel on click. Use a returned, uninstalled vendor. Only Java downloads can be cancelled. Read progress in `ctx.settings.get().java`.
- For `memoryPlanning`, read `await ctx.instances.memory()` with `instances.read + instances.details`. Check effective `mb`, resolved `automatic` and local `overridden`. Add `instances.write` for `setMemoryMode("auto")` to force automatic sizing, `"inherit"` to clear the override or `configure({maxMemoryMb:4096})` for a fixed limit. `setJava(id)` also needs `settings.read`. Pass null for automatic selection. `configure({isolated:true})` sets per-instance isolation.
- For `networkDiagnostics` grant `settings.read + settings.write`. On click call `ctx.network.check()`, `probeRoutes()` or `saveReport()`. Read `ctx.settings.get().network`. Probes require downloadStrategy auto. Save locally only when reportReady. No report text, credentials or paths are returned. Request operations are system, configure for instance changes and official for official entries.

### Account switcher

- Keep `scene.account` for a movable current-account menu with `ui.scene` alone. A full switcher can target `contributes.pages: ["accounts"]`. Replacing the page grants no account privileges.
- With `accountSlots`, `accounts.show` permits `ctx.accounts.list()`, `current()` and the `accounts` topic. Each slot has only a temporary id, current and reauth. current() can be null. Never persist or log IDs.
- `scene.accountSlot(id,"full",x,y,w,h)` needs `ui.scene + accounts.show`. Name, avatar or full display is host-drawn, private and noninteractive. Use separate buttons. On click recheck the temporary ID from the previous row against list().
- Enable `ctx.accounts.select(id)` only for other signed-in slots. It also needs `accounts.select`. For reauth use `ctx.accounts.add()` to open native sign-in. `ctx.accounts.wardrobe(id)` opens that slot's wardrobe without switching. The last two require only `accounts.show` and a real click.

### Configure an instance and read request results

- With `instanceProfiles`, use `instances.read + instances.details` for `await ctx.instances.profile()` on the selected instance. Times use UTC, play time uses seconds and automatic memory reports a recommended maximum. Addresses, paths and raw JVM options stay private. `await ctx.instances.icons()` only needs `instances.read`. Drawing a known key with `scene.minecraftIcon("mc:grass",24,24,48,48)` needs only `ui.scene`.
- Add `instances.write` to save or duplicate. Recheck the instance on click. Use `ctx.instances.configure(patch)` or `duplicate(name)`. Names take 1–64 trimmed characters. Wait for installs or version changes to finish. Save launch preferences during play for the next launch. Copy only when idle.
- Send only changed writable fields from `LuminaInstancePatch`. Empty objects, null and unknown fields are invalid. notes allows 1,024 characters and line breaks. homeMessage takes 128 characters on one line. Memory bounds use 512–32768 MiB in steps of 256. Check the effective minimum against the maximum even for a one-sided edit.
- `requestResults` needs no extra permission. Observe requests each render. `ctx.requests.last()` starts as null. Deduplicate by sequence. action is the button ID. accepted means the host checked and accepted the request. On failed read code. Track downloads separately. Notifications coalesce. Switching pages or instances starts a new scope. Returning from a child with the matching draft restores the previous result. A change event grants no action privileges.
- The following snippet needs only `instances.read`, `instances.details` and `instances.write`.

```js
async function main(ctx) {
  ctx.observe("instances", "requests");
  const { instances, state: s, event } = ctx;
  if (!instances.current()) return ui.page(ctx.extension.name, [ui.text("—")]);
  const item = await instances.profile();
  if (event.type === "action" && event.id === "star" &&
      s.id === item.id && s.star === item.favorite) {
    instances.configure({ favorite: !item.favorite });
  }
  s.id = item.id;
  s.star = item.favorite;
  const result = ctx.requests.last();
  const status = result?.action === "star" ? result.code || result.status : "";
  const label = item.favorite ? ctx.t({ "zh-CN": "取消收藏", "zh-TW": "移除最愛", en: "Unfavorite" })
    : ctx.t({ "zh-CN": "收藏", "zh-TW": "加入最愛", en: "Favorite" });
  return ui.page(item.name, [ui.button("star", label), ui.text(status || "—")]);
}
```

### Game state, worlds and ordering

- With `gameControl`, `instances.read` permits `ctx.game.state()`. It returns null with no selection. Launch from idle. Use `cancelStart()` only when starting and `stop()` only when running. Wait during cancelling. Cancel and Stop also need `game.control`.
- `worldLaunch` needs `instances.read + content.read`. `await ctx.game.worlds()` returns supported and up to 256 {id,name} entries. Offer ordinary launch when unsupported or unavailable. Quick play adds `game.launch`. Recheck the instance and temporary ID on click before calling `ctx.game.playWorld(id)`. Never persist IDs or substitute names or paths.
- `instanceOrder` requires `instances.read + instances.reorder`. Stage the drag on collection. On a separate action verify the original order and call `ctx.instances.move(id,before)` for one instance. Pass the ID that will follow it, or null only for the end of the whole list.

### Installed mod details, version changes and trash

`localModDetails` and `modVersions` require `instances.read + content.read`. Replace `localMod` or `modVersions` with `ui.scene`. Pass exact filenames from `ctx.mods.page()`, including .jar.disabled, to `ctx.mods.open(name)` or `ctx.mods.openVersions(name)` on click. Neither route accepts bare navigation or a shortcut. Request the original via `ctx.native.open` from the matching active view only. This example adds management access to pin a version.

```json
{"permissions":["ui.scene","instances.read","content.read","mods.manage"],"contributes":{"pages":["localMod"]}}
```

```js
async function main(ctx) {
  const name = ctx.mods.current();
  if (!name) return ui.scene([scene.text(ctx.extension.name, 24, 24, 600, 32)]);
  const mod = await ctx.mods.detail(name);
  const target = JSON.stringify([ctx.instances.current()?.id, name, mod.pinned]);
  if (ctx.state.target === target && ctx.event.type === "action" && ctx.event.id === "pin")
    ctx.mods.setPinned(name, !mod.pinned);
  ctx.state.target = target;
  ctx.observe("mods", "instances");
  const label = mod.pinned
    ? ctx.t({ "zh-CN": "解除锁定", "zh-TW": "解除鎖定", en: "Unpin" })
    : ctx.t({ "zh-CN": "锁定版本", "zh-TW": "鎖定版本", en: "Pin version" });
  return ui.scene([
    scene.text([...(mod.title || name)].slice(0, 100).join(""), 24, 24, 580, 42),
    scene.document("about", mod.description, 24, 96, 844, 404),
    scene.button("pin", label, 644, 24, 224, 42)
  ]);
}
```

- `ctx.mods.current()` returns a filename only on the two local routes. `detail(name)` reads local metadata on demand. A missing project stays null. Never guess provider IDs from title or modId. Use `scene.art` for a non-null icon with `catalog.read`.
- `await ctx.mods.versions(name,{limit:8})` adds `catalog.read`. The host resolves the provider and compatibility. query ≤80 characters. offset 0–16384. limit 1–64, default 20. Follow next until null.
- With `modIdentification`, declare `instances.read + content.read + catalog.read + mods.identify`. On click pass one exact installed filename to `ctx.mods.identify(name, source)`. Default to modrinth. Choose curseforge only when available. The host sends fingerprint metadata only. No file, fingerprint or credential reaches the script. Observe requests and mods, then refresh `(await ctx.mods.detail(name)).project`. Reuse valid same-provider records. No match raises not_found.
- For `modActions` add `mods.manage` to the two read grants to call `setPinned(name,pinned)`, `trash(name)` or `restore(name)`. Reread `await ctx.mods.trashPage()` for the exact restore name. Never infer collision suffixes. Conflicts return already_installed. No permanent deletion. Each operation needs a separate click.
- `update(name)` and `installVersion(name,fileId)` additionally need `catalog.read + content.install`. Use the selected versions item id. Unpin separately on mod_pinned. Offer version selection for no_update and refresh source data for not_found. Close the game before trash, restore or version changes. Disabled mods stay disabled. Reload the list after completion.

### Game versions and installation

- `minecraftVersions` and `loaderVersions` need `versions.read`. `await ctx.versions.minecraft({channel:'release'})` also accepts snapshot, history and fools. Omit channel for all. Pass the exact id to `await ctx.versions.loaders(id, 'fabric')`. Other families are quilt, forge and neoforge. query ≤80 characters, offset 0–16384, limit 1–128, default 40. Follow next until null. stale is browse-only. unsupported signals known incompatibility.
- `gameInstall` requires `versions.read + game.install`. On click, `ctx.install.create({name,mcVersion})` requests vanilla. Supply both loader and loaderVersion for a modded instance. Trim the name to 1–64 characters. `ctx.install.loader(loader,version)` additionally needs `instances.read`. Current instance only, no removal or family changes.

### Search, choose a release and install

- `catalogFilters` applies only to `search`. Use `gameVersions` with 1–12 values and `loaders` with 1–8 before deduplication. Match any within each group and all groups. Omit unrestricted groups. Avoid empty arrays, null and mixed singular/plural keys. `files` and `versions` keep singular filters.
- For `installedProjects` use `await ctx.catalog.installed(items, instanceId)` with `catalog.read + content.read + instances.read`. Pass 1–64 Mod hits or canonical `{source,id}` pairs. Local results preserve order and duplicates. Null means no verified binding. `status.installed` includes matching projects or filenames. `exact` requires a verified file ID or hash. `installedFileId` is for known same-source bindings. Null `enabled` means no file.

- `catalogSources` and `catalogPages` use `catalog.read`. Offer only `await ctx.catalog.sources()` values. Default modrinth. Use curseforge only if enabled by the authorized host. Never request keys, proxy a lookup or silently switch providers. Clear IDs and results when changing source. Use `categories(type,source)` for category IDs. Filter `search(text,{type,source})` by gameVersion and loader. limit 1–20, default 10. CurseForge uses positive decimal ID strings and requires offset + limit ≤ 10000.
- `await ctx.catalog.versions(project.id,{source:project.source})` lists files. query ≤80 characters, offset 0–16384, limit 1–64, default 20. Page with next. Narrow CurseForge keyword searches above 250 items by game or loader. files returns too_large above 32 matches.
- `contentInstall` needs `catalog.read + content.install`. Use `ctx.install.modpack` to download. Add `packs.import` for a custom preview. Otherwise the launcher handles it. For mod, shader or resourcepack call `ctx.install.content` with `instances.read`. Bind an authorized target. Only mods accept dependencies, default true, and require a matching game and loader. Status checks also need `content.read`.

Save the selection in `ctx.state.choice` using source and projectId from the chosen file, its id as fileId, the project type and the displayed instanceId. This recipe targets only the originally displayed current instance. Call `await requestInstall(ctx,ctx.state.choice)` inside `main`.

```js
async function requestInstall(ctx, choice) {
  if (ctx.event.type !== "action" || ctx.event.id !== "install" || !choice) return;
  const { source, projectId, fileId, type, instanceId } = choice;
  if (type === "modpack") {
    ctx.install.modpack({ source, projectId, fileId });
    return;
  }
  if (ctx.instances.current()?.id !== instanceId) return;
  const status = await ctx.catalog.status(projectId, fileId, { source, type, instanceId });
  if (status.compatible && !status.installed && !status.busy)
    ctx.install.content({ source, projectId, fileId, type, instanceId });
}
```

Each `ctx.install` call uses one real `action` and returns void. Lumina verifies the selection and queues the job directly. Track progress through `tasks.read`, `ctx.observe("tasks")` and `ctx.tasks.list()`. Cancellation requires `tasks.cancel` and a separate click.

For `taskMetrics`, `ctx.tasks.summary().total` counts tasks and running equals active. downloadedBytes, totalBytes and speedBps cover running byte tasks only. No byte tasks or an unknown total yields null totalBytes. For individual tasks read unit, done, total and speedBps. Use fraction from 0 to 1, or downloaded text if unknown.

### Import a modpack and export an instance

For `packWorkflows` call `ctx.observe("packs")`. With `packs.import` invoke `ctx.packs.pick()` on click for a .mrpack or .zip. Catalog downloads still need `content.install + catalog.read`. Only ready supplies pack. Wait for actual completion after submission.

On desktop, users who select your `importModpack` page and grant `packs.import` can drop a `.mrpack` or `.zip` on the window. Subscribe with `ctx.observe("packs")` and read the preview with `await ctx.packs.preview()`. A drop never installs the pack or exposes its path. Another drop cannot replace a pending preview.

```js
async function reviewPack(ctx) {
  ctx.observe("packs");
  const draft = await ctx.packs.preview();
  const id = ctx.event.type === "action" ? ctx.event.id : "";
  if (id === "pick") ctx.packs.pick();
  if (id === "import" && draft.pack && ctx.state.packId === draft.pack.id) {
    ctx.packs.import(draft.pack.id, { pinMods: true });
  }
  ctx.state.packId = draft.pack?.id ?? null;
  return draft;
}
```

- Optional `name` takes 1–64 trimmed characters on one line. `pinMods` defaults to true. On click, `discard()` cancels a pending pick, download or import or clears an inactive draft. It preserves original files, created instances and selection.
- With `packs.export + instances.read` use `ctx.packs` or `scope.packs` for export. `await entries({folder, offset, limit})` takes a directory ID. Omit folder or pass null for root. Offset 0–65535 and limit 1–128, default 64. parent and next may be null.
- `await select(ids, checked, options)` takes 1–256 distinct IDs in order. Parents override descendants. Render mixed before checked. `undo(options)` reverts one step and `reset(options)` restores defaults. These three temporary edits return the new page and may run on collection events.
- Call `export(format)` on click with modrinth, curseforge, prism or files. The player chooses where to save. `cancelExport()` keeps the selection. Refresh status, code and report through entries. Renew IDs after closing or replacing a page. Scripts receive no paths, file contents or credentials.

### Replace project details and handle Back

`pageSheets` adds contentDetail, createInstance, changeLoader, taskCenter and importModpack. Navigate directly to the last four. Project details need context. Call `ctx.catalog.open(id,type,source)` on click. Never bind or navigate to the bare detail route. Merge this read-only view into a manifest and let the player select it.

```json
{"permissions":["ui.scene","catalog.read"],"contributes":{"pages":["contentDetail"]}}
```

```js
async function main(ctx) {
  const ref = ctx.catalog.current();
  if (!ref) return ui.scene([scene.text(ctx.extension.name, 24, 24, 600, 32)]);
  const info = await ctx.catalog.detail(ref.id, ref.source);
  return ui.scene([
    info.icon && scene.art(info.icon, 28, 24, 52, 52, { alt: info.title }),
    scene.text(info.title, 96, 24, 720, 52, { size: 22 }),
    scene.document("about", info.body, 28, 96, 844, 410, { size: 16 })
  ]);
}
```

- With `catalogDetails`, current() supplies project context only on a detail screen. detail provides body, license, gallery and hasWiki. file returns filename and dependencies. Query changelog as needed. openLink requires a click. Targets are project, wiki or changelog. Only changelog takes fileId. No URLs.
- `documentSections` exposes `info.blocks`. Call `info.body.slice(start,end)` on the original UTF-16 string with inclusive start and exclusive end. heading levels 1–6, list depths 1–8. Other kinds are paragraph, quote, code and rule. Rules have empty ranges. Up to 256 blocks. Use the full body for an empty array. Body and changelog are plain text.
- `catalogArtwork` draws non-null icon or gallery art with `scene.art`, up to 32 distinct handles per scene. `sceneDocuments` makes long plain text scrollable and selectable with `scene.document`, up to 32768 UTF-8 bytes each and 8 documents per scene. Never execute body text as HTML.
- Call `ctx.navigation.back()` on click if `ctx.navigation.canGoBack()` is true. The parent receives context with state and form restored. `ctx.native.open("contentDetail")` requires active detail context. `ctx.native.dialog` always bypasses replacements. File pickers remain native.

## 5　Permissions and services

- Each action can request one primary effect and one optional toast. Instance selection, launch, join, changing settings, export and task cancellation need player actions. After selection wait for the next context before reading the new instance. Submission does not prove success.
- Pair `network` with 1–8 public HTTPS `origins`. Use lowercase domains without a path, trailing slash or default port. Exchange JSON through `ctx.net.get/post`. No redirects, custom headers or loopback/private targets. Validate responses and treat them as data.
- Pair `servers.status` or `game.join` with 1–16 `servers` entries. Match addresses exactly. Java status defaults to 25565 without SRV lookup. Let the recipient choose whether to join an invitation.
- Keep guest sessions in `ctx.state` only. Reads may be retried after a disconnect. Preserve drafts after failed messages or invites. Never retry sends automatically. The sample is an ephemeral guest service without Minecraft identity checks or NAT traversal.
- No official credentials, CurseForge keys, shell commands, arbitrary file access, DOM, fetch, require or dynamically downloaded scripts. Use published capabilities in preview and on desktop.

## 6　Budgets and verification

Allow at most 12 async calls per event, including at most four combined GET, POST and server status calls. Allow about 400 ms of script time and 18 s including waits. State, storage and form each get 64 KiB, scripts 256 KiB and style.css 96 KiB. The 512 KiB package cap excludes wallpaper and asset Base64 payloads. Allow 32 PNGs, each ≤1920 × 1200, with 4,194,304 total pixels and 2,097,152 Base64 characters.

Minecraft, Fabric, Quilt, Forge, NeoForge, Modrinth and CurseForge each have independent rolling limits of 12 per package and 30 in total per minute. Modrinth catalog traffic, detail requests and direct `ctx.net` calls to `api.modrinth.com` share its budget. Cache hits and coalesced waits count against event calls only. A 429 pauses all extensions for that service. Respect Retry-After with a 1–300 second bound and 60-second default.

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

For custom services, put a `mock.json` file with fictional data beside `lumina.json`. Only local preview reads it. The packer excludes it. Declare permissions, addresses and origins first. Match the method and full URL. POST bodies are ignored. Replace `json` with `error` for failure tests. Map a guest lobby using `social.origin` and `social.server`. See Test & package or `api/sdk/fixtures.mjs`.

Open the preview locally and stop it with Ctrl+C. Check empty lists, failures, all three window sizes and locales, light and dark themes, reduced motion, task cancellation and restart. Only test live services or games with authorization. Deliver runnable files, required permissions, tests performed and separate results for simulation and desktop. A preview cannot establish live connectivity or game launch.
