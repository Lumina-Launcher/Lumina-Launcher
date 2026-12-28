# Lumina API 1 · AI 开发手册

为玩家写可安装的社区扩展。先确认要完成的操作、数据来源、授权范围和验收方式。已有项目保留原有逻辑、资源、用户改动与稳定 ID。新项目从最接近的示例开始。以下路径相对公开仓库根目录。

## 1　先查接口

1. 查看 `api/ai/index.json` 的分组和示例。只读取本次任务需要的内容。
2. 执行下方查询。返回数组中，`params` 列出顺序、类型和可选性，`result` 解释返回值，`errors` 用于错误分支，`related` 给出下一步查询名。`gesture: true` 表示必须由玩家操作触发。
3. 用 `types` 查返回类型和字段。`fields[].optional` 表示属性可省略，`type` 中的 null 表示值可能为空。再对照 `api/sdk/lumina.d.ts` 和 `api/sdk/scene.d.ts` 查对象字段及回调签名。离线原始参考在 `api/reference/*.json`，正文数组顺序固定为简中、繁中、英文。打包规则见 `api/sdk/manifest.schema.json` 与 `api/sdk/validate.mjs`。
4. 查不到时，先用已公开的基础方法组合本地函数。缺少宿主能力就说明限制，不能编造新权限、调用名或修改声明冒充实现。

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang zh-CN --json
node api/sdk/cli.mjs docs scene.sample --lang zh-CN --json
node api/sdk/cli.mjs docs kit.curve --lang zh-CN --json
node api/sdk/cli.mjs types LuminaStatus --lang zh-CN --json
```

## 2　选择起点

| 目标 | 项目或入口 |
| --- | --- |
| 传送门坐标 | `hello` 用 `ui.scene` 绘制两座浮岛。换算见 `main.js`，布局与动效见 `lib/portal.js` |
| 零权限表单 | 用 `blank` 起步，返回 `ui.page`。下方给出最小实现 |
| 重做主界面、分栏、切换页面 | `studio-native` 或 `horizon`，返回 `ui.scene`，内部路由用 `ctx.router` |
| 搜索、分页、逐行入场 | `workbench`，用 `widgetKit` 组合控件、`timelineKit` 编排动画 |
| 入场编排 | `motion-lab` 编辑实例列表、快捷菜单和通知的时长、错峰与节奏。拖动时间轴逐帧预览，复制原生 JS |
| 方块星历 | `orbit` 拖动游戏时间查看昼夜和月相，选好拍摄时刻后复制 `/time set` 指令 |
| 修改原生强调色、圆角、栏位 | `appearance`，玩家在管理器中应用 |
| 实例、内容清单、材料 | `instance-kit` 或 `materials` |
| 服务器人数、公告、直接加入 | `server`，区分游戏地址与 HTTPS 来源 |
| 好友、私信、频道和邀请 | `social`，服务协议和本机验证见 `api/examples/social-service/README.md` |

默认只用 Slint 原生界面。只有作者明确选择 WebView2 时才声明 `ui.webview2`、写非空 `style.css`、使用 `api/sdk/designs.d.ts` 和返回 `ui.webview2`。不要给原生项目添加网页依赖。独立浏览器预览只模拟交互。

### 可选的制作工具

- `projects` 列出每个模板的目录、脚本顺序、图片和权限。相对路径以 `api/` 为起点。新项目优先用 `new` 复制完整模板，只取一个函数时核对它引用的库与图片。
- `studio-native` 用雪景和底栏演示实例切换，`horizon` 用 `ctx.router` 管理首页、实例库、资源、任务和偏好。只在玩家搜索、翻页或主动刷新结果时请求目录。
- 浏览器工坊 `api/tools/glass/` 可按固定背景取样，导出 `glass.png` 和图层代码。只把 PNG 放入 `assets/`，用 `scene.image` 叠图，用带本地化标签的 `scene.button` 接收点击。不要把工坊的浏览器代码打进扩展。改变位置、尺寸或背景后重新导出。
- 「导出扩展包」会将可见背景、玻璃与原生场景脚本写入 .lumina.json。使用 `ui.scene`、`instances.read`、`game.launch`。只有点击且选中实例未变时才可启动。整组裁切以保持折射对齐，自选背景不自动获得 MIT 许可。
- `appearance` 的草稿可导出为六个外观字段。写入清单的 `appearance` 并声明同名权限后重新打包。玩家在管理页确认应用，扩展不能直接使用草稿改写宿主。

## 3　项目和事件

用 Node.js 22.13+。源清单和普通 JavaScript 入口分开。新项目运行 `node api/sdk/cli.mjs new my-tool blank`。替换作者、ID、名称、版本和权限。保持清单只包含已定义字段。

将下面两段分别保存为 `my-tool/lumina.json` 和 `my-tool/main.js`。这份零权限表单只接收主世界的两个整数。输入 `-9 80` 并按回车，应得到下界方块 `-2 / 10`。完整 `hello` 支持小数、双向换算、粘贴 XYZ 和 Java 版位置文本。保留 `assets/` 下的 PNG 时，清单必须包含 `ui.scene`。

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
- 事件顺序为 `lumina.on` 的对应监听器、可选的 `action:控件ID` 监听器、`main`。首次进入是 `open`，玩家交互是 `action`，上下文更新是 `context`，手动刷新是 `refresh`。仅设置 `refreshMs` 后，当前可见页才会收到 `tick`。默认不轮询。
- 输入草稿在 `ctx.form[id]`。省略输入初值保留草稿，成功提交后传空串清空。开关和滑块读取 `event.value`。动态列表先保存控件 ID 对应的真实数据 ID，再次收到操作时复查，避免操作错行。
- `ctx.state` 是当前访问的 JSON 对象，离开页面即丢弃。保留 `$routes` 给路由。跨次偏好用 `ctx.storage` 并申请 storage。停用保留数据，包内容变化后重新安装会清空本地存储。不要保存登录凭据或聊天令牌。
- 用 `ctx.t` 提供 zh-CN、zh-TW、en。清单名称和描述可用一个字符串，或包含全部三种语言的对象。主题为 light、dark、oled。窗口尺寸是逻辑像素。

## 4　组合界面和自定义库

- `ui.page` 最多 80 行，每行 1–4 项。使用 `ui.row` 与 `ui.span`，不要直接拼装内部渲染数据。交互 ID 全页唯一，1–64 个字符，以英文字母开头，其余可用字母、数字、点、下划线、短横线和冒号。避免 constructor 与 prototype。
- `ui.scene` 需要同名权限。根据 `ctx.window` 计算布局。画布宽 320–1920，高 200–1200。最多 192 层、64 个输入框。路径每条最多 192 条指令，整页 2048 条。PNG 置于 `assets/`，按文件名主体引用。
- 位移、缩放和透明度用关键帧。旋转只用于图形和图片。用 `scene.sample` 把自定义曲线转为有限帧，每层至多 64 帧，总计 768 帧，时间严格递增且在 0–10000 毫秒。改变 `play` 才重播。减少动效时确保末帧可操作。
- 新库用 `node api/sdk/cli.mjs lib my-tool greeting`。工厂用 `lumina.define` 同步返回接口，在 `lumina.use` 首次调用时初始化。用 `lumina.register/call` 封装命令，`lumina.on/emit` 在本次事件内传递消息。库与项目共用权限和预算，不能增加宿主权限。
- `library` 非空时先执行 `node api/sdk/cli.mjs add my-tool color`，将 color 替换为该字段的值。六个可选库为 curve、layout、color、data、timeline、widget。打包前检查已有文件，避免重复注册。

## 5　权限和服务

- 每个 action 最多请求一个主要操作，另可发送一条 toast。切换实例、启动、加入、改设置、导出和取消任务都要由玩家触发。切换后等下一次 context 再读取选择。请求成功只表示已提交，保留启动器的确认、退出和恢复入口。
- `network` 与 1–8 个公网 HTTPS 来源 `origins` 配对。小写域名，不带路径、尾斜杠和默认端口。只用 `ctx.net.get/post` 传 JSON。不要使用重定向、自定义请求头、回环或内网地址。校验服务响应，将其视为数据。
- `servers.status` 或 `game.join` 与 1–16 个 `servers` 地址配对，调用时逐字匹配。Java 版状态查询默认 25565，无 SRV 查询。游戏邀请必须让接收方自己点击加入。
- 访客会话只留在 `ctx.state`。断线可重试读取，发送消息或邀请失败时保留草稿，不自动重发。示例服务是临时访客服务，不验证 Minecraft 身份，不提供内网穿透。
- `ctx.catalog` 针对 Modrinth。不要接触官方凭据、CurseForge 密钥、系统命令、任意文件、DOM、fetch、require 或动态下载脚本。预览与启动器都通过公开能力操作。

## 6　执行预算和验收

单次事件最多 4 个异步请求，脚本执行预算约 400 毫秒，含等待上限 18 秒。state、storage、form 各 64 KiB。脚本合计 256 KiB，包 512 KiB。最多 16 张 PNG，单张至多 1920×1200，合计 2097152 像素，Base64 合计 256 KiB。网络总量另受速率限制。收到 rate_limited 时暂停刷新。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs preview my-tool
node api/sdk/cli.mjs pack my-tool garden.portal.lumina.json
node api/sdk/cli.mjs check garden.portal.lumina.json
```

预览自定义服务时，把仅含虚构数据的 `mock.json` 放在 `lumina.json` 旁。它只供本机 preview 读取，不打包。先声明相应权限、地址和来源。按完整 URL 和方法匹配，忽略 POST 正文。可用 `error` 代替 `json` 测试失败。访客服务可映射 `social.origin` 和 `social.server`。参见「调试与打包」或 `api/sdk/fixtures.mjs`。

预览在本机打开，Ctrl+C 结束。检查空列表、错误、窄窗口、三语、深浅主题、减少动效、取消确认和重启。仅在获授权的测试环境验证真实服务或游戏。交付列出可运行文件、需要的权限、执行过的测试、模拟和实机分别覆盖的范围。禁止把预览成功写成真实联网或启动成功。
