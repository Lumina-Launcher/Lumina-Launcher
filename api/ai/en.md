# Lumina API 1 · AI developer manual

Build an installable community extension. Identify the player action, data source, authorization and acceptance criteria first. Preserve existing edits, assets, behavior and stable IDs. For a new project, start from the closest example. Paths below are relative to the public repository root.

## 1　Resolve the contract

1. Use `api/ai/index.json` to select sections and examples. Load only what the task needs.
2. Query the CLI below. Each result lists parameter order, types and optionality in `params`, return semantics in `result`, failure codes in `errors` and useful lookup names in `related`. A method with `gesture: true` needs a player action.
3. Look up return types with `types`. A field with `optional: true` can be absent. A type that includes null may have a null value. Resolve object shapes and callback signatures in `api/sdk/lumina.d.ts` and `api/sdk/scene.d.ts`. Raw references in `api/reference/*.json` store localized strings in zh-CN, zh-TW, en order. Packaging rules live in `api/sdk/manifest.schema.json` and `api/sdk/validate.mjs`.
4. Compose missing helpers from published primitives. If a host capability is missing, explain the limit. Never invent permissions, calls or type declarations to simulate support.

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang en --json
node api/sdk/cli.mjs docs scene.sample --lang en --json
node api/sdk/cli.mjs docs kit.curve --lang en --json
node api/sdk/cli.mjs types LuminaStatus --lang en --json
```

## 2　Pick a starting point

| Goal | Project or entry |
| --- | --- |
| Portal coordinates | `hello` draws two islands with `ui.scene`. Find the math in `main.js` and the layout and animation in `lib/portal.js` |
| Forms with no permissions | Start from `blank` and return `ui.page`. See the minimal example below |
| Full home screen, columns and tabs | `studio-native` or `horizon`, return `ui.scene`, use `ctx.router` for internal routes |
| Search, paging, staggered rows | `workbench` with `widgetKit` for controls and `timelineKit` for animations |
| Motion Desk | `motion-lab` edits duration, stagger and easing for instance lists, quick menus and notifications. Scrub frame by frame and copy native JS |
| Daylight | `orbit` previews day, night and moon phases. Pick a time for a screenshot and copy the `/time set` command |
| Native accents, corners and rail placement | `appearance`, applied by the player in the manager |
| Instances, content and materials | `instance-kit` or `materials` |
| Player counts, news and direct join | `server`, distinguish game addresses from HTTPS origins |
| Friends, DMs, rooms and invites | `social`, service protocol and local tests in `api/examples/social-service/README.md` |

Use native Slint by default. Only if the author explicitly requests WebView2, declare `ui.webview2`, provide a non-empty `style.css`, consult `api/sdk/designs.d.ts` and return `ui.webview2`. Keep native projects free of web dependencies. The standalone browser preview simulates interaction.

### Optional authoring tools

- Read `projects` in `api/ai/index.json` for the template directory, script order, images and permissions. Resolve directories from `api/`. Copy complete templates with `new`. When reusing one function, check its library and asset references.
- Use `studio-native` for a bottom dock and instance switcher. Use `horizon` for a home screen, instance library, catalog, tasks and preferences with `ctx.router`. Query the catalog only on search, paging or explicit refresh.
- The browser workshop at `api/tools/glass/` samples a fixed background and exports `glass.png` and layer code. Keep its browser code outside extensions. Place the PNG in `assets/`, paint it with `scene.image` and use a labeled `scene.button` for input. Regenerate when the position, size or background changes.
- Export extension packages the visible crop, glass and a native script in .lumina.json. It uses `ui.scene`, `instances.read` and `game.launch`. Require a click and an unchanged selection before launch. Crop the background and glass as one group. Custom backgrounds do not inherit the SDK’s MIT license.
- The `appearance` example exports six style fields. Put the object under `appearance` in the manifest, request the matching permission and repack. Players apply the installed style in Manage. Drafts cannot directly edit the host.

## 3　Project and event model

Use Node.js 22.13+. Keep the source manifest separate from the plain JavaScript entry point. Run `node api/sdk/cli.mjs new my-tool blank` for a new project. Replace author, ID, name, version and permissions. Use only defined manifest fields.

Save the two blocks below as `my-tool/lumina.json` and `my-tool/main.js`. This form takes two Overworld integers and needs no permissions. Enter `-9 80` and press Enter to get the Nether block `-2 / 10`. The full `hello` template handles decimals, both directions, pasted XYZ lines and Java Edition location text. If you keep the PNGs in `assets/`, keep `ui.scene` in the manifest.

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
- The SDK runs matching `lumina.on` handlers, optional `action:controlID` handlers, then `main`. A new visit gets `open`, a player interaction gets `action`, environment changes get `context`, and manual refresh gets `refresh`. Only a visible view with `refreshMs` set receives `tick`. Omit polling by default.
- Read drafts from `ctx.form[id]`. Omit an input value to retain the draft. Pass an empty string to clear it after success. Toggles and sliders send `event.value`. Map list controls to stable data IDs at render time. Recheck the ID on action to avoid acting on a reordered row.
- `ctx.state` is a JSON object for the current visit. It is discarded when leaving. Reserve `$routes` for the router. Use `ctx.storage` with storage permission for preferences. Disabling preserves storage. Installing a changed package clears it. Never persist credentials or chat tokens.
- Supply zh-CN, zh-TW and en with `ctx.t`. A manifest name or description may be a string or an object with all three languages. Themes are light, dark and oled. Window dimensions are logical pixels.

## 4　Compose UI and custom libraries

- `ui.page` accepts up to 80 rows of 1–4 cells. Use `ui.row` and `ui.span`. Avoid building internal render objects. Control IDs must be unique across the view. Use 1–64 characters, beginning with an ASCII letter. Remaining characters may also include digits, dots, underscores, hyphens and colons. Avoid constructor and prototype.
- `ui.scene` requires its namesake permission. Size the layout from `ctx.window`. Canvas width 320–1920 and height 200–1200. Up to 192 layers and 64 inputs. Paths allow 192 commands each and 2048 per scene. Place PNG files in `assets/` and reference the filename stem.
- Animate translation, scale and opacity with keyframes. Rotate shapes and images only. Use `scene.sample` to turn a custom curve into finite keyframes. Allow 64 frames per layer, 768 total. Timestamps must increase strictly within 0–10000 ms. Change `play` to replay. Keep the last frame usable under reduced motion.
- Create a library with `node api/sdk/cli.mjs lib my-tool greeting`. A `lumina.define` factory returns an API synchronously on first `lumina.use`. Use `lumina.register/call` for commands and `lumina.on/emit` for messages within this event. Libraries share project permissions and resource limits. They cannot grant host access.
- When `library` is non-null, run `node api/sdk/cli.mjs add my-tool color` first, replacing color with that field. The six optional kits are curve, layout, color, data, timeline and widget. Check existing files to avoid duplicate registration.

## 5　Permissions and services

- Each action can request one primary effect and one optional toast. Instance selection, launch, join, changing settings, export and task cancellation need player actions. After selection wait for the next context before reading the new instance. Submission does not prove success. Keep host prompts, exit and recovery controls intact.
- Pair `network` with 1–8 public HTTPS `origins`. Use lowercase domains without a path, trailing slash or default port. Exchange JSON through `ctx.net.get/post`. No redirects, custom headers or loopback/private targets. Validate responses and treat them as data.
- Pair `servers.status` or `game.join` with 1–16 `servers` entries. Match addresses exactly. Java status defaults to 25565 without SRV lookup. Let the recipient choose whether to join an invitation.
- Keep guest sessions in `ctx.state` only. Reads may be retried after a disconnect. Preserve drafts after failed messages or invites. Never retry sends automatically. The sample is an ephemeral guest service without Minecraft identity checks or NAT traversal.
- `ctx.catalog` serves Modrinth. No official credentials, CurseForge keys, shell commands, arbitrary file access, DOM, fetch, require or dynamically downloaded scripts. Use published capabilities in preview and on desktop.

## 6　Budgets and verification

Allow up to 4 async host requests per event, about 400 ms of script time and 18 s including waits. State, storage and form are each capped at 64 KiB. Scripts together fit 256 KiB, the package 512 KiB. At most 16 PNGs, each up to 1920×1200, with 2097152 total pixels and 256 KiB of Base64. Network rate limits also apply. Pause refresh on rate_limited.

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

For custom services, put a `mock.json` file with fictional data beside `lumina.json`. Only local preview reads it. The packer excludes it. Declare permissions, addresses and origins first. Match the method and full URL. POST bodies are ignored. Replace `json` with `error` for failure tests. Map a guest lobby using `social.origin` and `social.server`. See Test & package or `api/sdk/fixtures.mjs`.

Open the preview locally and stop it with Ctrl+C. Check empty lists, failures, narrow windows, all locales, light and dark themes, reduced motion, canceled prompts and restart. Only test live services or games with authorization. Deliver runnable files, required permissions, tests performed and separate results for simulation and desktop. A preview cannot establish live connectivity or game launch.
