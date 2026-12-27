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
| Native tools and forms | `hello`, return `ui.page` |
| Full home screen, columns and tabs | `studio-native` or `horizon`, return `ui.scene`, use `ctx.router` for internal routes |
| Search, paging, staggered rows | `workbench` with `widgetKit` for controls and `timelineKit` for animations |
| Paths, rotation, sliders and palettes | `motion-lab` or `orbit`, use `scene.*` and optional kits |
| Native accents, corners and rail placement | `appearance`, applied by the player in the manager |
| Instances, content and materials | `instance-kit` or `materials` |
| Player counts, news and direct join | `server`, distinguish game addresses from HTTPS origins |
| Friends, DMs, rooms and invites | `social`, service protocol and local tests in `api/examples/social-service/README.md` |

Use native Slint by default. Only if the author explicitly requests WebView2, declare `ui.webview2`, provide a non-empty `style.css`, consult `api/sdk/designs.d.ts` and return `ui.webview2`. Keep native projects free of web dependencies. The standalone browser preview simulates interaction.

## 3　Project and event model

Use Node.js 22.13+. Keep the source manifest separate from the plain JavaScript entry point. Run `node api/sdk/cli.mjs new my-tool hello` for a new project. Replace author, ID, name, version and permissions. Use only defined manifest fields.

```json
{"api":1,"id":"garden.count","version":"0.1.0","author":"Garden","name":"Garden","permissions":[]}
```

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  const { state, event } = ctx;
  state.count ??= 0;
  if (event.type === "action" && event.id === "plus") state.count++;
  return ui.page(ctx.extension.name, [
    ui.metric(ctx.t({ "zh-CN": "次数", "zh-TW": "次數", en: "Count" }), state.count),
    ui.button("plus", "+ 1", "primary")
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
node api/sdk/cli.mjs pack my-tool garden.count.lumina.json
node api/sdk/cli.mjs check garden.count.lumina.json
```

For custom services, put a `mock.json` file with fictional data beside `lumina.json`. Only local preview reads it. The packer excludes it. Declare permissions, addresses and origins first. Match the method and full URL. POST bodies are ignored. Replace `json` with `error` for failure tests. Map a guest lobby using `social.origin` and `social.server`. See Test & package or `api/sdk/fixtures.mjs`.

Open the preview locally and stop it with Ctrl+C. Check empty lists, failures, narrow windows, all locales, light and dark themes, reduced motion, canceled prompts and restart. Only test live services or games with authorization. Deliver runnable files, required permissions, tests performed and separate results for simulation and desktop. A preview cannot establish live connectivity or game launch.
