# Lumina API 1 · AI 开发手册

> **正在开发中，接口和行为后续可能变动。** 请按目标启动器版本核对 `ctx.app.features`，再调用接口。

为玩家写可安装的社区扩展。先确认要完成的操作、数据来源、授权范围和验收方式。已有项目保留原有逻辑、资源、用户改动与稳定 ID。新项目从最接近的示例开始。以下路径相对公开仓库根目录。

### 如果目标是重做整套界面

1. 优先用 `ui.scene`。把 `{"pages":["home","mods","modSearch","settings"],"window":"custom"}` 合并到 `contributes`，按项目修改页面列表。按 `ctx.app.page` 渲染所接管的页面。独立打开时处理 `community`，无需添加主标签。玩家可以整套应用或逐页选用。
2. `window: "custom"` 要求所有场景返回 `frame`。用 `scene.windowControl` 放置关闭、透明拖移区和可选的最小化按钮。用 `ctx.navigation.items()` 与 `ctx.navigation.open(id)` 自排导航。
3. 用 `scene.account`、`scene.part` 和 `scene.rail` 移动控件并保留行为。要另改某个手势，声明 `contributes.bindings`。只改原生材质、背景和颜色用 `appearance`。
4. 用 `contributes.entries` 注册工具，`ctx.navigation.entries()` 绘制工具菜单。要沿用当前壁纸，给 `ui.scene` 传 `wallpaper: true`。
5. 下载与详情页可分别接入。版本用 `ctx.versions`，安装用 `ctx.install`，项目详情声明 `contentDetail`。
6. 首次安装授予权限。仅更新扩大权限、网站、游戏服务器或特权范围时再次提示。已授权操作真实点击后直接执行。登录和文件选择由宿主处理。无需绘制扩展管理入口。只有设计需要时，才在点击事件中调用 `ctx.native.dialog("community")`。见 `#layout/integration`。

## 1　先查接口

1. 查看 `api/ai/index.json` 的分组和示例。只读取本次任务需要的内容。
2. 执行下方查询。返回数组中，`params` 列出顺序、类型和可选性，`result` 解释返回值，`errors` 用于错误分支，`related` 给出下一步查询名。`gesture: true` 要求真正的 `action` 事件。
3. 用 `types` 查类型。`optional: true` 可省略，包含 `null` 的字段可为空值。查 `api/sdk/lumina.d.ts`、`scene.d.ts`、`appearance.d.ts` 和 `motion.d.ts`。`api/reference/contract.json` 是 API 1 词表和上限，不是方法列表。方法参考中的三语字符串依次为简中、繁中、英文。
4. 查不到时，先用已公开的基础方法组合本地函数。缺少宿主能力就说明限制，不能编造新权限、调用名或修改声明冒充实现。

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang zh-CN --json
node api/sdk/cli.mjs types LuminaAppearance --lang zh-CN --json
node api/sdk/cli.mjs docs scene.sample --lang zh-CN --json
node api/sdk/cli.mjs docs kit.curve --lang zh-CN --json
node api/sdk/cli.mjs types LuminaStatus --lang zh-CN --json
```

## 2　选择起点

| 目标 | 项目或入口 |
| --- | --- |
| 传送门坐标 | `hello` 用 `ui.scene` 绘制两座浮岛。换算见 `main.js`，布局与动效见 `lib/portal.js` |
| 零权限表单 | 用 `blank` 起步，返回 `ui.page`。下方给出最小实现 |
| 原生换肤、替换页面 | `seaglass` 保留布局。`horizon` 用 `contributes.pages` 接管四页。独立场景可从 `studio-native` 开始 |
| 搜索、分页、逐行入场 | `workbench`，用 `widgetKit` 组合控件、`timelineKit` 编排动画 |
| 入场编排 | `motion-lab` 编辑实例列表、快捷菜单和通知的时长、错峰与节奏。拖动时间轴逐帧预览，复制原生 JS |
| 方块星历 | `orbit` 拖动游戏时间查看昼夜和月相，选好拍摄时刻后复制 `/time set` 指令 |
| 修改原生强调色、圆角、栏位 | `appearance`，玩家在管理器中应用 |
| 实例、内容清单、材料 | `instance-kit` 或 `materials` |
| 服务器人数、公告、直接加入 | `server`，区分游戏地址与 HTTPS 来源 |
| 好友、私信、频道和邀请 | `social`，服务协议和本机验证见 `api/examples/social-service/README.md` |

默认使用原生 Slint。仅作者明确选择 WebView2 时声明 `ui.webview2`、提供非空 `style.css`、查 `api/sdk/designs.d.ts`。它仅支持独立页，与 `ui.scene` 互斥。浏览器预览使用模拟数据。

### 先选接入方式

- 所有包都用 `api: 1`。纯声明包至少包含 `appearance`、`contributes.layout` 或 `contributes.bindings`。省略 `main.js`、`lib/`、`refreshMs` 及打包字段 `main`，空串和空白脚本无效。
- 原位换肤只需 `appearance` 同名权限，保留原布局、数据和操作。只改快捷操作时 `permissions: []` 即可。快捷操作指向 `self` 或 `entry:<id>` 才需要脚本入口。
- 独立页实现 `main(ctx)`。普通表单用 `ui.page`，整页用 `ui.scene`。接管某页须有 `ui.scene`、`main.js`、`contributes.pages`。首页明确列出 `home`。自定义全窗另选 `contributes.window`。
- `ctx.app.features` 列出能力，`ctx.has` 检查权限。玩家可安装并应用整套，或先启用再按项选择。

### 只改几个原生控件

使用 `nativeLayout`。把下列字段加入清单。纯布局无需脚本或权限。隐藏首页相机、把模组按钮排在最前，并在末尾加入设置入口。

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

- 合法键直接查 `api/reference/contract.json` 的 `layout.hide`、`layout.rows`、`layout.pages`。hide 和 rows 至少提供一个，传入时非空。每组 1–12 个不同项。原生键只能在所属组使用。`*` 在当前位置插入其余默认项，不写则丢弃未列项。hide 优先。
- `page:<id>` 打开玩家选择的页面。`entry:<id>` 只能指向本包已声明工具，需要 `main.js`。原生项标签由宿主本地化。不同扩展可分别接管不同的隐藏项或工具组。仅对原生界面生效，不改自绘场景。
- `contributes.tab` 仅脚本包可指定。true 添加独立主标签，false 隐藏本包主标签。省略时只有未声明 pages、bindings、layout、entries 的脚本包默认添加。 `ctx.navigation.items()` 反映标签选择，但不应用原生布局中的隐藏、排序或临时插入项。
- `instance.menu` 打开本包工具时，若目标仍有效且有 `instances.read`，`entry` 事件可带 `instanceId`。验证后使用 `ctx.instances.at(instanceId)`，不自动切换或获得操作权限。其他入口可能只带 id。

### 原生换肤与场景

先读 `api/sdk/appearance.d.ts` 和 `api/types/appearance.json`。查 `LuminaAppearance`、`LuminaPageRoute`、`LuminaMaterialStyle` 和 `LuminaBindings`。每个对象至少指定一项，省略无用字段。

| 能力 | 实现规则 |
| --- | --- |
| `nativeAppearance` | `background.source` 选 `user` 由玩家选图，选 `package` 必须附根目录 `wallpaper.png`。单独预算 4 MiB、每边 ≤4096、总共 ≤8388608 像素。不要把 Base64、路径或 URL 写入源清单 |
| `material` 与 `parts` | `normal → selected → focus → hover → pressed → disabled`，同名字段后者覆盖。`palette` 配色，`appearance.pages` 分页覆盖。缩小 `range` 收细边缘，少量 `blur` 保留中心纹理，`protection` 保护文字 |
| `motionGraph` · `wallpaperMotion` · `spriteSheets` | `appearance.motion` 依赖 `appearance.background`。运算图与精灵图见下文 |
| `independentBindings` · `nativeShortcuts` | `contributes.bindings` 按部件定义 `context`、`middle`，实例和版本另有 `activate`。看 `LuminaBindings` |
| `extensionEntries` | 入口与快捷操作分开。见下文「工具入口与自建库」。 |
| `libraryMount` | 在顶层用 `lumina.mount` 预先加载监听器。 |
| `sceneWallpaper` | `ui.scene` 的 `wallpaper` 只允许宿主绘制。 |
| `instanceRail` | `appearance.instanceRail` 默认点击展开，打开后悬停某行显示操作。整栏悬停展开需显式选 `hover` |
| `customWindow` · `navigationItems` | 用 `contributes.window`、`scene.windowControl` 和 `ctx.navigation.items()` 重排标题栏与导航。 |
| `pageOverrides` | `contributes.pages` 从 `LuminaPageRoute` 选择，非空不重复。按 `ctx.app.page` 分派，独立入口为 `community` |
| `pageProviders` | 「安装并应用」启用整套页面、快捷操作和外观。「仅安装并启用」保留现状。之后可单项启停或选「应用全部页面」「应用全部操作」「应用整套界面」 |
| `sceneBackdrop` | 矩形、按钮、账号和原生控件的 `backdrop`。默认透明填充，最多 24 层。只采样下层背景、图片、纯色矩形含圆角，不返回像素 |
| `nativeParts` | 用 `scene.account` 或 `scene.part` 重新布局原生控件，保留菜单和快捷入口。见下方示例 |
| `hostImages` | `scene.account` 由宿主绘制头像，空间足够时附账号名。`scene.instanceIcon` 另需 `instances.read`。不旋转、不读取账号资料 |
| `portableRail` | `scene.rail(x,y,height)` 每页一个，高度至少 160，原生宽 52 或 264。需 `ui.scene`、`instances.read`、`instances.select`。默认点击展开，展开后悬停单行可打开 Mod、设置和文件夹，无删除。整栏 hover 需显式启用。不能放入其他面板 |
| `scenePopovers` | `scene.popover` 返回触发区与子层，保持相邻。每页最多 12 组，每组 1–32 层，不能嵌套或放入 rail。位置和延迟由宿主控制。触发区不派发 action，操作按钮照常检查权限 |
| `sceneCollections` | 用 `scene.collection` 多选或拖拽排序。收到事件后传回更新的列表。 |
| `sceneScroll` | 用 `scene.scroll` 混排图文与控件。滚轮和键盘交给 Slint，默认不发送事件。 |
| `sceneGestures` | `scene.zone` 最多 32 个，必需 `alt` 和 `triggers`。`click` 与 `double` 互斥。`gesture` 仅更新状态和视图。用可见按钮发起 `action`，文档中 `gesture: true` 指需要 `action` |

### 原生功能和最小权限
| 能力 | 权限和调用 |
| --- | --- |
| `changeEvents` | 每次绘制用 `ctx.observe` 订阅所需变化。按主题检查读取权限。 |
| `nativeViews` | 点击时可选用 `ctx.native.open(page)` 指定内置工具，或 `ctx.native.dialog(kind)` 进入预设对话框。常规跳转用 `ctx.navigate` |
| `instanceDetails` | `instances.read` 加 `instances.details`。仅 `ctx.instances.current()` 附加 `lastPlayed`、`loaderVersion`（可空）、`notes`、`homeMessage` |
| `nativeActions` | 点击调用 `ctx.instances.openFolder(kind)`，需 `instances.read` 和 `instances.openFolder`。`root`, `screenshots`, `mods`, `config`, `saves`, `logs`, `shaderpacks`, `resourcepacks` |
| `contentPages` · `modBatch` | 用 `content.read` 分页，点击后批量启停另需 `mods.toggle`。 |
| `modMetadata` 与 `modToggle` | `content.read` 允许 `await ctx.mods.list()`。缓存字段缺失时回退文件名。启停另需 `mods.toggle`。点击后将当前完整文件名交给 `ctx.mods.setEnabled(nameOrNames, enabled)`，变更后刷新 |
| `gamePreferences` | `settings.read` 读取 `ctx.settings.get()`。`settings.write` 可写单项或用 `patch` 一次提交多项。 |
| `officialExtensions` | 用 `extensions.read` 查询 `ctx.extensions.official()` 的官方扩展名称、ID 和安装状态 |
| `officialActions` | `ctx.extensions.open(id)` 需要 `extensions.read` 和真实点击，支持 blueprints、wardrobe、terrain。优先打开已选替代页。 |

`LuminaSettings` 所有字段必有。`setWallpaperFps` 和 `setInstanceRailCentered` 控制启动器。辅助预设含 `accessibilityEnabled`、`gameSystemLanguage`、`monochromeLogo`、`disableNarratorHotkey`、`showSplash`、`skipOnboarding`、`toggleSprint`、`toggleSneak` 和 `mouseSide`。每项用 `setXxx(value)`。`showSplash: true` 显示闪烁标语。`mouseSide` 取 0/1/2，对应 F5、鼠标 4、鼠标 5，缺侧键用 F5。辅助预设含视野等，仅在未游玩且未初始化的实例首次启动时按游戏版本应用。关闭预设仍可保存。

### 可选的制作工具

- `projects` 列出每个模板的目录、脚本顺序、图片和权限。相对路径以 `api/` 为起点。新项目优先用 `new` 复制完整模板，只取一个函数时核对它引用的库与图片。
- `studio-native` 用雪景和底栏演示实例切换，`horizon` 用 `ctx.app.page` 区分首页、模组、添加模组和设置，内部导航用 `ctx.router`。只在玩家搜索、翻页或主动刷新结果时请求目录。
- 浏览器工坊 `api/tools/glass/` 可按固定背景取样，导出 `glass.png` 和图层代码。只把 PNG 放入 `assets/`，用 `scene.image` 叠图，用带本地化标签的 `scene.button` 接收点击。不要把工坊的浏览器代码打进扩展。改变位置、尺寸或背景后重新导出。
- 「导出扩展包」会将可见背景、玻璃与原生场景脚本写入 .lumina.json。使用 `ui.scene`、`instances.read`、`game.launch`。只有点击且选中实例未变时才可启动。整组裁切以保持折射对齐，自选背景不自动获得 MIT 许可。
- `appearance` 的草稿可导出为六个外观字段。写入清单的 `appearance` 并声明同名权限后重新打包。玩家在管理页应用，扩展不能直接使用草稿改写宿主。

## 3　脚本项目和事件

用 Node.js 22.13+。源清单和普通 JavaScript 入口分开。新项目运行 `node api/sdk/cli.mjs new my-tool blank`。替换作者、ID、名称、版本和权限。保持清单只包含已定义字段。

将下面两段分别保存为 `my-tool/lumina.json` 和 `my-tool/main.js`。这份零权限表单只接收主世界的两个整数。输入 `-9 80` 并按回车，应得到下界方块 `-2 / 10`。完整 `hello` 支持小数、双向换算、粘贴 XYZ 和 Java 版位置文本。保留此场景 `assets/` 下的 PNG 时，清单必须包含 `ui.scene`。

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

- 文件按 `lib/*.js` 文件名顺序合并，再接 `main.js`。每次事件重新执行。顶层注册库和监听器，数据读写放进 `main(ctx)`。异步方法用 `async function main(ctx)` 和 `await`。一次返回一个页面。
- 先执行通用事件监听器，再执行 `action:id`、`gesture:id`、`entry:id`、`collection:id` 或 `scroll:id`，最后调用 `main`。首次访问是 `open`，环境变化是 `context`，手动刷新是 `refresh`。只在可见且配置 `refreshMs` 时收到 `tick`。
- 输入草稿在 `ctx.form[id]`。省略输入初值保留草稿，成功提交后传空串清空。开关和滑块读取 `event.value`。动态列表先保存控件 ID 对应的真实数据 ID，再次收到操作时复查，避免操作错行。
- `ctx.state` 是当前访问的 JSON 对象，离开页面即丢弃。保留 `$routes` 给路由。跨次偏好用 `ctx.storage` 并申请 storage。停用保留数据，包内容变化后重新安装会清空本地存储。不要保存登录凭据或聊天令牌。
- 用 `ctx.t` 提供 zh-CN、zh-TW、en。清单名称和描述可用一个字符串，或包含全部三种语言的对象。主题为 light、dark、oled。窗口尺寸是逻辑像素。

## 4　组合界面和自定义库

- `ui.page` 最多 80 行，每行 1–4 项。使用 `ui.row` 与 `ui.span`，不要直接拼装内部渲染数据。交互 ID 全页唯一，1–64 个字符，以英文字母开头，其余可用字母、数字、点、下划线、短横线和冒号。避免 constructor 与 prototype。
- 整窗最小、默认、宽为 820 × 480、900 × 560、1080 × 680。原生主题和 `contributes.window: "custom"` 用整窗。默认场景和 WebView2 的 `ctx.window.height` 已扣 38，分别为 442、522、642。`insetTop` 不再重复扣减。
- `ui.scene` 需要同名权限。根据 `ctx.window` 计算布局。画布宽 320–1920，高 200–1200。最多 192 层、64 个输入框。路径每条最多 192 条指令，整页 2048 条。PNG 置于 `assets/`，按文件名主体引用。
- 位移、缩放和透明度用关键帧。旋转只用于图形和图片。用 `scene.sample` 把自定义曲线转为有限帧，每层至多 64 帧，总计 768 帧，时间严格递增且在 0–10000 毫秒。改变 `play` 才重播。减少动效时确保末帧可操作。
- 新库用 `node api/sdk/cli.mjs lib my-tool greeting`。工厂用 `lumina.define` 同步返回接口，在 `lumina.use` 首次调用时初始化。用 `lumina.register/call` 封装命令，`lumina.on/emit` 在本次事件内传递消息。库与项目共用权限和预算，不能增加宿主权限。
- `library` 非空时先执行 `node api/sdk/cli.mjs add my-tool color`，将 color 替换为该字段的值。六个可选库为 curve、layout、color、data、timeline、widget。打包前检查已有文件，避免重复注册。

### 移动原生控件

只移动或改形时保留控件身份。下例申请 `["ui.scene", "instances.read", "instances.select"]`，直接放在 `main.js`。账号本身只需 `ui.scene`。二级菜单收起时省略控件层，展开时再放入布局。左键菜单与右键快捷入口会随账号移动。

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

- `scene.account`、`scene.rail` 与 `scene.part` 合计最多 32 层。无脚本事件、ID、triggers 或旋转。账号或部件设 `enabled: false` 仅展示，整条实例栏不接受选项。`scene.instanceIcon` 始终仅显示图标。
- 读取 `permissionsByTarget`。`instance` 需要有效 `instanceId` 和读、选权限。`version` 需 `instances.read`，`launch` 需 `game.launch`。`logo`、`account`、`statusBar` 无额外权限。
- `scene.part("camera", …)` 需要 `instances.read` 和 `instances.openFolder`。点击仅打开当前实例截图目录，不能新增绑定。
- `content` 选 `auto`、`icon`、`label` 或 `custom`。自绘时提供非空 `alt`，可见内容与点击区必须重合。原生动作沿用 `contributes.bindings`，不叠加 `scene.zone` 截走点击。

### 右键账号进入第三方衣橱

把这段合并到独立 `ui.scene` 项目。选「安装并应用」，或另选「皮肤与披风」页面及账号右键快捷操作。仅需 `ui.scene`，无需官方衣橱。

```json
{"permissions":["ui.scene"],"contributes":{"pages":["wardrobe"],"bindings":{"account":{"context":"wardrobe"}}}}
```

账号右键默认没有跳转。只选择衣橱页面不会新增快捷操作。启用 `contributes.bindings.account.context` 为 `wardrobe` 的操作后，右键才会打开所选衣橱。移动或放进 `scene.popover` 要保留 `scene.account`。停用操作或改为 `default` 后不跳转。

`blueprints` 和 `terrain` 也可独立接管。`ctx.navigate` 和 `ctx.extensions.open` 采用玩家选择。`ctx.native.open` 直达原版，需要对应官方模块。缺少必要模块或账号时返回 `unavailable`，不跳转。

### 悬停面板与行内展开

在 `blank` 中声明 `ui.scene`。先画可见入口，另放相同尺寸的触发区。`options.width` 和 `height` 指面板大小。子层坐标从面板左上角算。下面是悬停右弹菜单，改为 `trigger: "click", placement: "inline"` 即可点击推开下方内容。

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

`hover` 也接受点击和键盘，`context` 在右键松开时打开。用 Esc、点击外部或换页关闭。提供非空 `alt`，面板 ID 不与控件重复。交互范例见 `api/examples/horizon/main.js` 的 `actionsFor`。

### 自定义全窗和导航

合并清单字段并使用以下入口。独立页与接管页都要传 `frame`，默认窗口禁止传。按钮、透明拖移区使用同一画布坐标，2–8 个，不重叠不越界。关闭一个，最小化最多一个，按钮宽高 24–128。至少一个透明拖移区，最小 48 × 16。自绘图标用 `glyph: "none"` 与透明填充。宿主在顶层处理操作，无脚本回调。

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

`ctx.navigation.items()` 返回有序快照，`active`、`folded` 表示当前和折叠。`extensions.read` 另提供已安装的官方工具及社区标签。`community.<id>` 可能超过按钮 ID 上限 64，使用短按钮 ID，在 `state` 保存映射。点击后复核当前快照，再传完整键给 `ctx.navigation.open`。标签键 `create` 是蓝图，`ctx.navigate("create")` 是新建实例。

`wallpaper` 默认关闭。打开时，透明区域显示玩家当前应用的壁纸和动效，无图用 `background`。只需 `ui.scene`。不可得知壁纸是否存在，也不能读取像素或路径。预览只用模拟的 PNG 或本包壁纸。

### 工具入口与自建库

把字段合并到带 `main.js` 的清单。功能入口无需权限，可由社区管理页、已应用的快捷操作或自定义按钮打开。中键只指向本包声明的入口。需要管理按钮时，点击调用 `ctx.native.dialog("community")`。

```json
{"contributes":{"entries":[{"id":"packs","title":{"zh-CN":"资源包","zh-TW":"資源包","en":"Resource packs"}}],"bindings":{"version":{"middle":"entry:packs"}}}}
```

每包 1–8 个，ID 唯一且符合 `^[a-z][a-z0-9_-]{0,31}$`。标题为单一字符串或完整三语对象，每种语言 1–36 字符。下面的库放在 `lib/tools.js`，在 `main` 用 `lumina.use("garden.tools").active("packs")` 判断要显示的工具。列出资源包文件另需 `content.read`。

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

- 顶层 `lumina.mount` 可早于 `define`，至少一个键，去重后最多 128 个。每次运行先执行所有顶层声明，再按首次请求顺序初始化库。依赖用 `use`。在回调、工厂或 `main` 内调用 `mount` 报 `invalid_registration`。
- 只读 `entry` 事件依次触发 `entry`、`entry:<id>` 和 `main`。可更新状态或路由。只有宿主能附带目标实例 ID。启动游戏等操作另放可见按钮。
- `ctx.navigation.entries()` 返回只读 `{extension,name,id,title}` 数组，默认只见本包。跨包列出或打开需 `extensions.read`。订阅 `ctx.observe("navigation")`。在 `action` 中核对两个 ID 后调用 `ctx.navigation.openEntry(extension,id)`。预览仅试本包。

可选的项目根文件 `project.d.ts` 通过全局接口合并提示参数和返回类型。运行时不要导入此文件，也不放进 `lib/` 或包内。

```ts
interface LuminaLibraries {
  "garden.tools": { active(id: string): boolean }
}
interface LuminaCommands {
  "garden.active": (id: string) => boolean
}
```

### 固定标题，滚动任务

需要 `ui.scene` 和 `tasks.read`。只有列表参与滚动。订阅 `tasks` 后重绘仍使用同一个区域 ID。空列表也要保留至少一个子层。

```js
function main(ctx) {
  ctx.observe("tasks");
  const jobs = ctx.tasks.list();
  const layers = jobs.map((job, i) => scene.text(
    job.title + "  ·  " + (job.percent == null ? job.status : job.percent + "%"),
    8, i * 44, 724, 40
  ));
  if (!jobs.length) layers.push(scene.text("暂无任务", 8, 0, 724, 40));
  return ui.scene([
    scene.text("任务 · " + jobs.length, 24, 10, 740, 36, { size: 22 }),
    scene.scroll("jobs", 24, 54, 752, 330, {
      contentHeight: Math.max(330, layers.length * 44), layers
    })
  ], { width: 800, height: 400 });
}
```

- 可见区最小 24 × 20，不大于场景。内容从可见区大小起，宽默认与可见区一致，最大 8192 × 16384。每区 1–128 层，整页最多 8 区，含容器共 192 层。根层左上角限 ±1920、±1200。子层用非负局部坐标，完整放进内容框。保留顺序，不嵌套滚动区、浮层或实例栏。
- 同一 ID 重绘保留位置，缩小时自动限制范围。只在想定位时改 `startX` 或 `startY`。Shift + 滚轮横移。内层列表或文档滚到边缘后外层接手。滚动条覆盖内容，右侧和底部建议各留约 10 个逻辑像素。
- 需要按位置加载时设 `notify: true`。用 `lumina.on("scroll:jobs", (e, ctx) => { ctx.state.remaining = e.maxY - e.y })` 读取剩余高度。用户停止滚动约 150 毫秒后才可能收到事件。`x/y/maxX/maxY` 用场景单位。初次显示、恢复或脚本定位均不发送。页面忙碌或关闭时可能收不到。滚动没有操作权限。

### 多选和拖拽排序

仅需 `ui.scene`。按住 Ctrl 切换、Shift 范围选取，空白处拖动框选。启用 `reorder` 后拖动把手移动一行，保留选择。`duration` 0–500 毫秒，默认 160，尊重减少动效。禁用行不可选或主动拖动。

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

- 事件 `collection` 或 `collection:worlds`。`change` 取 `select`、`reorder`、`activate` 或 `context`。`item` 在空白开始或全选时可为空串。只有排序提交完整 `order`。用可见按钮发起宿主操作，激活事件也无 `action` 权限。
- 筛选后用当前列表 ID 作为 `mergeSelection` 的第二参数。给控件传可见选择，`mergeOrder` 只替换参与排序的槽位。每次重绘传回新数据。
- 1–2048 行，每页最多 8 个列表、总计 4096 行。单次输出上限 512 KiB。长文本分页。列表可放进 `scene.popover`，不旋转，不加 `backdrop`。

### 动态壁纸和四格水纹

`api/sdk/motion.d.ts` 是数据结构，`api/sdk/motion.d.mts` 是创作工具声明。用 Node 从 `api/sdk/motion.mjs` 导入 `buildMotion`、`validateMotion`、`compileMotion`。只把运算图写入 `appearance.motion`。不在扩展运行时调用这些工具，不执行逐帧 JS 或视频。操作符、通道和预算查 `api/reference/contract.json` 的 `motion`。

每层 1–60 FPS，默认 24。设置 → 外观 → 动态壁纸帧率可关闭或选 12/15/24/30/45/60，默认上限 30。实际取较低值并受可见区域预算限制。失焦、最小化、隐藏时停帧，长时间不可见时回收大图。关闭或减少动效时仅显示静态壁纸。本地图替换包内壁纸时隐藏原图的区域动画，还原后恢复。

在澄海副本中把 `assets/glimmer.png` 替换为 `api/art/ripples.png`，文件名用 `assets/ripples.png`。用下方对象替换整个 `appearance.motion`。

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

### 订阅变化、分页和批量操作

- `ctx.observe("instances", "mods")` 在可见页每次绘制时重新订阅。入口和库可多次调用，同名合并，不传参数不改变本次订阅。下次省略某项即取消。默认不监听，不后台轮询，不补发历史。
- `theme`、`navigation`、`requests` 无额外权限。`accounts` 需 `accounts.show`。`tasks`、`settings`、`instances`、`extensions` 需各自的 `.read`，`mods` 需 `content.read`。实例变化含运行状态。模组只报告宿主已知变化，不监视任意目录。 packs 需 `packs.import` 或 `packs.export`。
- 变化合并成 `{type:"change",topics:[...]}`，仅带只读主题名。依次调用 `lumina.on("change", fn)`、按 topics 排序的 `change:主题` 监听器、`main`。重新读取所需快照。无 `action` 权限。
- `await ctx.content.page("worlds", {offset:0,limit:32})` 与 `await ctx.mods.page({query:"fabric",enabled:true})` 都需要 `content.read`。后者可附带已有的标题和版本缓存。每页计一次异步调用。
- `offset` 0–16384，`limit` 1–256 默认 64。`query` 去除两端空白后最多 80 字符，按文件名做不分大小写的字面匹配。省略 `enabled` 时不筛状态。先按小写名、再按原名排序。取 `items`，`next` 为下页 offset，`null` 结束。筛选变化归零。扫描最多 16384 项，`truncated` 为真时 `total` 只反映扫描范围。小目录的 `list` 超过 1024 个匹配项或扫描不完整时抛 `too_large`。
- `modPageMetadata` 下仅 `ctx.mods.page({metadata:true})` 额外要求 `instances.read`，每页 1–64，默认 64，目录超 16384 项报 `too_large`。query 也查名称、别名、模组 ID 和作者。更新字段只取可靠缓存，图标绘制另需 `ui.scene + catalog.read`。
- 批量启停另需 `mods.toggle`。用 `scene.collection` 记录选择，点击可见按钮后复核实例与完整文件名，再调用一次 `ctx.mods.setEnabled(names, false)`。单个字符串或 1–64 个文件名，总计 ≤8192 UTF-8 字节。保留 `.jar` 和 `.jar.disabled`。忽略大小写和停用后缀时不允许重名。一次提交整组，任一目标无效则拒绝整组。变更后刷新。完整流程见 `#launcher/batch`。

### 操作任意实例

`targetInstances` 使用 `instances.read`。每次渲染按 `ctx.instances.list()` 给出的真实 ID 重新取句柄，失效时 `no_instance`。重名和换序很常见。只把稳定 ID 放入 `ctx.state`。

```js
async function inspectMods(ctx, id) {
  const scope = ctx.instances.at(id);
  const page = await scope.mods.page({ metadata: true, limit: 32 });
  return { instance: scope.info(), state: scope.game.state(), page };
}
```

- 以上另需 `content.read`。`scope` 复用 profile、memory、configure、duplicate、setJava、setMemoryMode、openFolder、game、content、mods 和导出用 packs。签名、附加权限和手势规则相同。`scope.mods` 无 current、open、openVersions。
- 只有 `scope.open(section)` 同时选中并跳转。真实点击，另需 `instances.select`。目标为 overview、instanceSettings、mods、modSearch、export、changeLoader。不再调用 select。
- `modFileLocation` 的 `ctx.mods.reveal(name)` 或 `scope.mods.reveal(name)` 需 `instances.read + instances.openFolder + content.read` 和点击。只传同一实例的完整文件名，保留 `.disabled`。

### 设置、Java 和内存

`settingsPatch` 的写操作每次点击只调一个方法。`ctx.settings.set(key, value)` 与专用 setter 等效。用 `ctx.observe("settings", "requests")` 读回状态。

`defaultIsolation` 和 `isolated` 只保存隔离偏好，不自动迁移或合并已有目录。`verboseLogs` 只设置原生详细日志偏好，不能屏蔽所有提示。

```js
function saveSize(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "save") {
    ctx.settings.patch({ fullscreen: false, windowWidth: 1280, windowHeight: 720 });
  }
}
```

- 只提交 `LuminaSettingsPatch` 内的变更项。空对象、未知项、null、嵌套 patch、只读 proxyMode、curseforgeAvailable、java、network 使整组失败。`ctx.window.resetSize()` 用 `settings.write`。`ctx.settings.openDataFolder()` 只用 `data.openFolder`。
- `javaRuntimes` 使用 `settings.read`。`await ctx.java.list()` 返回当次进程有效的运行时 ID。`await ctx.java.choices(major)` 支持 8/11/16/17/21/25。再加 `java.manage` 可点击 scan、import、install(major, vendor) 或 cancel。仅传返回且未安装的厂商。cancel 仅取消 Java 下载。进度读 `ctx.settings.get().java`。
- `memoryPlanning` 使用 `instances.read + instances.details` 读取 `await ctx.instances.memory()`。`mb` 为有效上限，`automatic` 为自动，`overridden` 为实例有独立覆盖。另加 `instances.write` 用 `setMemoryMode("auto")` 强制自动、`"inherit"` 取消覆盖，固定值用 `configure({maxMemoryMb:4096})`。`setJava(id)` 另需 `settings.read`，null 恢复自动。`configure({isolated:true})` 单独隔离实例。
- `networkDiagnostics` 使用 `settings.read + settings.write`。点击时调用 `ctx.network.check()`、`probeRoutes()` 或 `saveReport()`，读取 `ctx.settings.get().network`。测速只在 downloadStrategy 为 auto 时可用，报告在 reportReady 时可本地保存。扩展得不到报告正文、凭据或路径。系统操作名为 system，实例设置为 configure，官方入口为 official。

### 账号切换器

- 只移动当前账号菜单用 `scene.account`，仅需 `ui.scene`。把多账号切换器放到 `contributes.pages: ["accounts"]` 时，按 `accountSlots` 处理。换页本身不授予账号权限。
- `accounts.show` 允许 `ctx.accounts.list()`、`current()` 和订阅 `accounts`。每项只有临时 id、current、reauth。current() 可为 null。不要持久化或记录 ID。
- `scene.accountSlot(id,"full",x,y,w,h)` 需 `ui.scene + accounts.show`。name、avatar 或 full 由宿主绘制，不返回身份资料，无点击行为。另放按钮。点击时从上次绘制的行号找到临时 ID，再用 list() 核对。
- 已登录的其他账号才可 `ctx.accounts.select(id)`，还需 `accounts.select`。当前项禁用切换。reauth 时用 `ctx.accounts.add()` 回到原生登录。打开指定衣橱用 `ctx.accounts.wardrobe(id)`，不会切换当前账号。后两者只需 `accounts.show` 和点击。

### 配置实例与读取请求结果

- `instanceProfiles` 用 `instances.read + instances.details` 读取 `await ctx.instances.profile()`，只面向当前实例。游玩时长按秒计，时间为 UTC，自动内存上限是建议值。无地址、路径、原始 JVM 参数。图标键由 `await ctx.instances.icons()` 提供，只需 `instances.read`。已知键可用 `scene.minecraftIcon("mc:grass",24,24,48,48)` 绘制，只需 `ui.scene`。
- 写入再加 `instances.write`。点击时核对实例，调用 `ctx.instances.configure(patch)` 或 `duplicate(name)`。副本名和实例名去除两端空白后 1–64 字符。安装或更换版本时等待。游戏中可保存供下次启动使用的偏好，复制须等游戏退出。
- 对照 `LuminaInstancePatch`，只提交被改动的可写字段。空对象、null 和其他字段无效。notes 可换行，最多 1024 字符。homeMessage 单行 128。内存两端 512–32768 MiB，步长 256，下限不能大于上限。只改一项也要和另一端的有效值比较。
- `requestResults` 无需额外权限。每次绘制订阅 requests，`ctx.requests.last()` 最初为 null。按 sequence 去重，action 是按钮 ID。accepted 表示通过检查并受理，failed 读取 code。下载进度另查任务。通知可合并。切页或切实例重新计，从子页返回并恢复原草稿时恢复该记录。change 不可触发操作。
- 以下片段仅需 `instances.read`、`instances.details` 和 `instances.write`。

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

### 游戏状态、存档与排序

- `gameControl` 用 `instances.read` 查询 `ctx.game.state()`，无实例为 null。idle 允许启动，starting 才能 `cancelStart()`，running 才能 `stop()`，cancelling 等待。取消与停止另需 `game.control`。
- `worldLaunch` 使用 `instances.read + content.read`。`await ctx.game.worlds()` 返回 supported 和最多 256 个 {id,name}。保留普通启动作为无支持或 unavailable 时的选择。直达另需 `game.launch`。点击后核对实例和临时 ID，再传 `ctx.game.playWorld(id)`。不可传名称或路径，不持久保存 ID。
- `instanceOrder` 使用 `instances.read + instances.reorder`。拖拽先在 collection 事件中暂存顺序。另一次 action 核对原列表后调用 `ctx.instances.move(id,before)`。before 为移动后紧随其后的真实实例 ID，移到全表末尾才传 null。每次移动一个。

### 已安装模组的详情、选版和回收站

`localModDetails` 和 `modVersions` 使用 `instances.read + content.read`。单独接管 `localMod` 或 `modVersions` 另需 `ui.scene`。用 `ctx.mods.page()` 中的准确文件名，包括 .jar.disabled。点击后用 `ctx.mods.open(name)` 或 `ctx.mods.openVersions(name)`。不可直接导航或绑定这两页。`ctx.native.open` 只能从对应活动页临时打开原版。下例仅增加锁定权限。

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

- `ctx.mods.current()` 只在上述两页给出文件名。`detail(name)` 按需取得本地信息。project 可为 null，不从标题、modId 猜项目。非空图标用 `scene.art` 时另需 `catalog.read`。
- `await ctx.mods.versions(name,{limit:8})` 另需 `catalog.read`。宿主核对来源与兼容性，query 最多 80 字符，offset 0–16384，limit 1–64，默认 20。使用 next 到 null。
- `modIdentification` 在 `instances.read + content.read + catalog.read + mods.identify` 下支持 `ctx.mods.identify(name, source)`。点击传一个已装文件的完整名称。source 默认 modrinth，仅在可用时传 curseforge。宿主只提交指纹信息，脚本拿不到文件、指纹和密钥。观察请求结果和 mods，重读 `(await ctx.mods.detail(name)).project`。已有有效同源记录时复用，失配 not_found。
- `modActions` 的 `setPinned(name,pinned)`、`trash(name)` 和 `restore(name)` 在两项读取权限外需要 `mods.manage`。用 `await ctx.mods.trashPage()` 重读文件名再恢复。自动编号的名字不可推测，重名返回 already_installed。没有永久删除。每项操作均需单独点击。
- `update(name)` 或 `installVersion(name,fileId)` 再加 `catalog.read + content.install`。取 versions 中选中的 id。mod_pinned 先独立解锁，no_update 让玩家选版，not_found 刷新来源。移入、恢复和换版需游戏退出。换版保留停用状态，完成后重读列表。

### 游戏版本与安装

- `minecraftVersions` 与 `loaderVersions` 需要 `versions.read`。`await ctx.versions.minecraft({channel:'release'})` 也支持 snapshot、history、fools，省略 channel 为全部。将准确的 id 传给 `await ctx.versions.loaders(id, 'fabric')`。另有 quilt、forge、neoforge。query 最多 80 字符，offset 0–16384，limit 1–128，默认 40。使用 next 到 null。stale 仅供浏览，unsupported 代表确认不支持。
- `gameInstall` 需要 `versions.read + game.install`。点击后 `ctx.install.create({name,mcVersion})` 创建原版，带加载器再同时传 loader 与 loaderVersion。实例名去首尾空白后 1–64 字符。`ctx.install.loader(loader,version)` 另需 `instances.read`，限当前实例，不能换系列或卸载。

### 搜索、选文件与安装

- `catalogFilters` 只用于 `search`。`gameVersions` 1–12 项，`loaders` 1–8 项，去重前计数。同组任选，跨组同时符合。省略未限组，禁止空数组、null 及同名单复数共存。`files` 和 `versions` 仍用单值。
- `installedProjects` 的 `await ctx.catalog.installed(items, instanceId)` 需要 `catalog.read + content.read + instances.read`。传 1–64 个模组搜索结果或正式 `{source,id}`。仅查指定实例本地，顺序和重复保留，null 表示尚无可靠绑定。`status.installed` 包括同项目或同名文件，`exact` 需文件 ID 或内容验证。`installedFileId` 仅同源已知，`enabled` 为 null 表示无文件。

- `catalogSources`、`catalogPages` 用 `catalog.read`。从 `await ctx.catalog.sources()` 选择。默认 modrinth。仅宿主已授权时可用 curseforge，不要索取密钥、代查或自动换源。切换来源清空旧数据和标识。`categories(type,source)` 返回该来源的分类 ID。`search(text,{type,source})` 通过 gameVersion 和 loader 过滤，limit 1–20，默认 10。CurseForge 用正整数十进制字符串 ID，offset + limit ≤ 10000。
- `await ctx.catalog.versions(project.id,{source:project.source})` 返回项目文件。query 最多 80 字符，offset 0–16384，limit 1–64，默认 20。按 next 翻页，不自行推算。CurseForge 关键字搜索范围超过 250 项需限定游戏版本或加载器。files 超过 32 项返回 too_large。
- `contentInstall` 需要 `catalog.read + content.install`。整合包交由 `ctx.install.modpack` 下载。另有 `packs.import` 时自定义预览，否则使用启动器预览。模组、光影包、资源包用 `ctx.install.content`，另需 `instances.read`。可指定授权实例。仅模组允许 dependencies，默认 true，要求游戏与加载器均匹配。检查状态另需 `content.read`。

选择时存入 `ctx.state.choice`，保留 file.source、file.projectId、file.id 作为 fileId、project.type 和显示的目标实例 ID。下例只安装到原先显示的当前实例。在 `main` 中调用 `await requestInstall(ctx,ctx.state.choice)`。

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

每个 `ctx.install` 调用占用一次真实 `action` 并返回 void。启动器核对后直接排队。用 `tasks.read`、`ctx.observe("tasks")` 和 `ctx.tasks.list()` 更新进度。取消需要 `tasks.cancel` 和一次单独点击。

`taskMetrics` 中 `ctx.tasks.summary().total` 为任务数，running 与 active 同义。downloadedBytes、totalBytes、speedBps 只汇总运行中的字节任务。没有此类任务或总量不全时 totalBytes 为 null。单项读 unit、done、total、speedBps。fraction 取 0–1，未知时显示 downloaded 文本。

### 整合包导入与实例导出

`packWorkflows` 订阅 `ctx.observe("packs")`。`packs.import` 允许点击 `ctx.packs.pick()` 选择 .mrpack 或 .zip。资源下载仍需 `content.install + catalog.read`。只有 ready 提供 pack。不要把请求受理当作创建成功。

桌面端选用你的 `importModpack` 页并授予 `packs.import` 后，用户可把 `.mrpack` 或 `.zip` 拖入窗口。用 `ctx.observe("packs")` 监听，再用 `await ctx.packs.preview()` 读取预览。宿主不会自动安装或传出路径。再次拖入不会覆盖待确认的包。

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

- `name` 可省略，自定义名称去两端空白后单行 1–64 字符。`pinMods` 默认 true。`discard()` 取消进行中的选取、下载、导入，或清空静止草稿。只在点击时执行。保留原文件、已创建实例和原选择。
- `packs.export + instances.read` 允许 `ctx.packs` 或 `scope.packs` 操作导出清单。`await entries({folder, offset, limit})` 用目录 ID，根目录省略或传 null。offset 0–65535，limit 1–128，默认 64。parent、next 可为 null。
- `await select(ids, checked, options)` 接受 1–256 个不同 ID，依次应用。父项覆盖后代，显示时 mixed 优先于 checked。`undo(options)` 撤销一步，`reset(options)` 恢复默认。三者只改临时勾选并返回新页，可由 collection 事件调用。
- 点击时调用 `export(format)`，传 modrinth、curseforge、prism 或 files。玩家选择保存位置。`cancelExport()` 取消导出并保留勾选。重读 entries 的 status、code、report。页面关闭或替换后重取 ID。导入导出不返回路径、文件内容或凭据。

### 自定义资源详情与返回

`pageSheets` 支持 contentDetail、createInstance、changeLoader、taskCenter 和 importModpack。后四项可直接 `ctx.navigate`。详情需要项目上下文，点击后用 `ctx.catalog.open(id,type,source)`，禁止直接 navigate 或绑定裸名称。下例是只读详情，合并清单并由玩家选择该页。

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

- `catalogDetails` 的 current() 仅详情返回项目。detail 提供 body、license、gallery、hasWiki。file 返回 filename 和 dependencies。changelog 按需查询。openLink 需点击，目标 project、wiki、changelog，只有最后一种要求 fileId，不传网址。
- `documentSections` 提供 `info.blocks`。只对原始 `info.body` 执行 `slice(start,end)`，按 UTF-16 取左闭右开区间。heading 层级 1–6，list 深度 1–8，其余为 paragraph、quote、code、rule。rule 范围为空。最多 256 段，空数组时显示全文。正文和更新日志均为纯文本。
- `catalogArtwork` 用 `scene.art` 绘制非空 icon 与 gallery.art，每个场景最多 32 个不同句柄。`sceneDocuments` 用 `scene.document` 显示可滚动选取的纯文本，每项最多 32768 个 UTF-8 字节，每场景 8 个。禁止把正文当 HTML 执行。
- `ctx.navigation.canGoBack()` 为 true 时响应返回点击，调用 `ctx.navigation.back()`。父页恢复 state 与 form 并收到 context。`ctx.native.open("contentDetail")` 仅限已打开的详情。`ctx.native.dialog` 直接打开原生界面。文件选择使用系统对话框。

## 5　权限和服务

- 每个 action 最多请求一个主要操作，另可发送一条 toast。切换实例、启动、加入、改设置、导出和取消任务都要由玩家触发。切换后等下一次 context 再读取选择。请求成功只表示已提交。
- `network` 与 1–8 个公网 HTTPS 来源 `origins` 配对。小写域名，不带路径、尾斜杠和默认端口。只用 `ctx.net.get/post` 传 JSON。不要使用重定向、自定义请求头、回环或内网地址。校验服务响应，将其视为数据。
- `servers.status` 或 `game.join` 与 1–16 个 `servers` 地址配对，调用时逐字匹配。Java 版状态查询默认 25565，无 SRV 查询。游戏邀请必须让接收方自己点击加入。
- 访客会话只留在 `ctx.state`。断线可重试读取，发送消息或邀请失败时保留草稿，不自动重发。示例服务是临时访客服务，不验证 Minecraft 身份，不提供内网穿透。
- 不要接触官方凭据、CurseForge 密钥、系统命令、任意文件、DOM、fetch、require 或动态下载脚本。预览与启动器都通过公开能力操作。

## 6　执行预算和验收

每事件总计最多 12 次异步请求，其中 GET、POST 和服务器状态合计最多 4 次。脚本约 400 毫秒，含等待上限 18 秒。state、storage、form 各 64 KiB，脚本 256 KiB，style.css 96 KiB。排除壁纸与素材的 Base64 内容后，包限 512 KiB。素材最多 32 张 PNG，单张 ≤1920 × 1200，共 4,194,304 像素和 2,097,152 个 Base64 字符。

Minecraft、Fabric、Quilt、Forge、NeoForge、Modrinth、CurseForge 每个来源独立限流，每包每分钟 12 次，所有包合计 30 次。对于 Modrinth，目录联网、详情请求与 `ctx.net` 直连 `api.modrinth.com` 共用同一额度。缓存命中和合并等待仅计事件调用。429 共享 1–300 秒冷却，默认 60，按 Retry-After 等待。冷却期暂停重试。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

预览自定义服务时，把仅含虚构数据的 `mock.json` 放在 `lumina.json` 旁。它只供本机 preview 读取，不打包。先声明相应权限、地址和来源。按完整 URL 和方法匹配，忽略 POST 正文。可用 `error` 代替 `json` 测试失败。访客服务可映射 `social.origin` 和 `social.server`。参见「调试与打包」或 `api/sdk/fixtures.mjs`。

预览在本机打开，Ctrl+C 结束。检查空列表、错误、三档窗口、三语、深浅主题、减少动效、任务取消和重启。仅在获授权的测试环境验证真实服务或游戏。交付列出可运行文件、需要的权限、执行过的测试、模拟和实机分别覆盖的范围。禁止把预览成功写成真实联网或启动成功。
