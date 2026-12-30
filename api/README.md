# Lumina API 1

| Language | Developer guide | AI manual | Examples | Glass |
| --- | --- | --- | --- | --- | --- | --- |
| 简体中文 | [开发者百科](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN) | [AI 开发手册](ai/zh-CN.md) | [示例库](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-CN#examples) | [玻璃材质工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-CN) |
| 繁體中文 | [開發者百科](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-TW) | [AI 開發手冊](ai/zh-TW.md) | [範例庫](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=zh-TW#examples) | [玻璃材質工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-TW) |
| English | [Developer guide](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en) | [AI manual](ai/en.md) | [Examples](https://lumina-launcher.github.io/Lumina-Launcher/api/?lang=en#examples) | [Glass workshop](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=en) |

## 简体中文

**正在开发中，接口和行为后续可能变动。** 无需安装启动器，打开百科就能试示例、查参数、生成清单。安装扩展需要支持 API 1 的 Lumina 桌面版。本仓库不提供启动器安装包。

要保留布局、换背景和材质，在仓库根目录运行 `node api/sdk/cli.mjs new my-theme seaglass`。主题只需外观权限。只做快捷操作可用零权限的 `contributes.bindings`。玩家在管理器里分别应用。

只隐藏相机、重排模组按钮或插入设置入口，用 `contributes.layout`。静态布局可零权限且无需脚本。已有脚本包可用 `contributes.tab` 控制主标签。

要重排导航和窗口按钮，在 `ui.scene` 项目中声明 `contributes.window` 为 `custom`。要替换指定页面，参考 `horizon` 的 `contributes.pages`。首页也要明确声明，由玩家选择。

用 `contributes.entries` 声明工具，再用 `ctx.navigation.openEntry` 把入口放在自定义按钮或菜单里。用 `lumina.mount` 让库在首个事件前注册监听器。场景设 `wallpaper: true` 可保留玩家壁纸。

开发下载页看「下载与安装」。用 `ctx.versions` 查询游戏和加载器，`ctx.catalog` 读取资源版本，`ctx.install` 交给启动器核对并直接排队。「重做资源详情」展示独立布局与返回导航。

「启动设置与诊断」包含 Java、内存和网络状态。「整合包导入与导出」展示怎样在自己的页面选包、预览和勾选导出内容。按实例 ID 操作用 `ctx.instances.at(id)`。

「游戏、实例与本地模组」演示如何从存档启动、取消启动、拖动实例排序，以及给已安装的模组换版本或从回收站还原。

下载完整仓库，使用 Node.js 22.13 或更高版本。在包含 `api` 文件夹的仓库根目录执行命令，无需安装依赖。

```sh
node api/sdk/cli.mjs new my-tool hello
node api/sdk/cli.mjs preview my-tool
```

打开终端显示的本机网址。在「传送门坐标」中输入 `-9 80`，按回车。下界的 X 为 `-1.125`，所在方块为 `-2`。点「切换方向」可按相反比例换算。

`main.js` 负责换算，`lib/portal.js` 用 `ui.scene` 绘制两座浮岛。保存后预览自动更新。想从零权限表单起步，可改用 `node api/sdk/cli.mjs new my-form blank`。按 Ctrl+C 停止预览。发布前修改 `lumina.json` 中的 ID、名称、作者和版本。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs pack my-tool
```

安装项目目录中生成的 `<id>.lumina.json`。离线阅读用 `node api/sdk/cli.mjs book --lang zh-CN`。在接口页点「复制给 AI」可取出当前方法的参数、示例和限制。

## 繁體中文

**正在開發中，介面與行為日後可能調整。** 開啟百科就能試用範例、查詢參數及產生資訊清單。安裝擴充功能需要支援 API 1 的 Lumina 桌面版。此儲存庫未提供啟動器安裝檔。

要保留配置、更換背景與材質，在儲存庫根目錄執行 `node api/sdk/cli.mjs new my-theme seaglass`。佈景主題僅需外觀權限。只做快捷操作可用零權限的 `contributes.bindings`。玩家在管理員裡分別套用。

只隱藏相機、重排模組按鈕或加入設定入口，使用 `contributes.layout`。靜態版面無須權限及指令碼。已有指令碼套件可用 `contributes.tab` 控制主分頁。

要重排導覽與視窗按鈕，在 `ui.scene` 專案中宣告 `contributes.window` 為 `custom`。要替換指定頁面，參考 `horizon` 的 `contributes.pages`。首頁也要明確宣告，由玩家選擇。

用 `contributes.entries` 宣告工具，再用 `ctx.navigation.openEntry` 把入口放在自訂按鈕或選單裡。用 `lumina.mount` 讓函式庫在第一個事件前註冊監聽器。場景設 `wallpaper: true` 可保留玩家桌布。

開發下載頁請看「下載與安裝」。用 `ctx.versions` 查詢遊戲和載入器、`ctx.catalog` 讀取資源版本、`ctx.install` 交給啟動器核對後直接排入佇列。「重做資源詳細資料」示範獨立配置與返回導覽。

「啟動設定與診斷」包含 Java、記憶體和網路狀態。「整合包匯入及匯出」示範如何在自訂頁面選取、預覽和勾選匯出內容。依實例 ID 操作使用 `ctx.instances.at(id)`。

「遊戲、實例與本機模組」示範如何從存檔啟動、取消啟動、拖曳實例排序，以及為已安裝的模組切換版本或從資源回收筒還原。

下載完整儲存庫，使用 Node.js 22.13 以上版本。在包含 `api` 資料夾的儲存庫根目錄執行指令，不需額外安裝相依套件。

```sh
node api/sdk/cli.mjs new my-tool hello
node api/sdk/cli.mjs preview my-tool
```

開啟終端機顯示的本機網址。在「傳送門座標」中輸入 `-9 80`，按 Enter。地獄的 X 為 `-1.125`，所在方塊為 `-2`。按「切換方向」可依相反比例換算。

`main.js` 負責換算，`lib/portal.js` 以 `ui.scene` 繪製兩座浮島。儲存後預覽會自動更新。若要從零權限表單開始，可改用 `node api/sdk/cli.mjs new my-form blank`。按 Ctrl+C 停止預覽。發佈前更改 `lumina.json` 中的 ID、名稱、作者及版本。

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs pack my-tool
```

安裝專案資料夾產生的 `<id>.lumina.json`。執行 `node api/sdk/cli.mjs book --lang zh-TW` 可離線閱讀。介面頁的「複製給 AI」可取得當前方法的參數、範例與限制。

## English

**In development. APIs and behavior may change.** Try examples, check parameters and build a manifest in the guide. Desktop installation requires a Lumina build with API 1 support. This repository does not include a launcher installer.

To keep the native layout and restyle its surfaces, run `node api/sdk/cli.mjs new my-theme seaglass`. Themes need only the appearance permission. Shortcut-only packages can use `contributes.bindings` with zero permissions. Players apply the two independently.

Use `contributes.layout` to hide the camera, move Mods or add a Settings entry without a script or permissions. A scripted package can control its dedicated tab with `contributes.tab`.

For custom navigation and window controls, set `contributes.window` to `custom` in a `ui.scene` project. For page replacements see `contributes.pages` in `horizon`. Include Home explicitly and let players choose it.

Declare tools in `contributes.entries` and open them from your own buttons or menus with `ctx.navigation.openEntry`. Call `lumina.mount` for libraries that listen to the first event. Set `wallpaper: true` in scenes to keep the player’s wallpaper.

See Downloads and installation for `ctx.versions`, `ctx.catalog` and `ctx.install`. The launcher verifies requests and queues jobs directly. Custom project details covers layout and back navigation.

See Launch settings and diagnostics for Java, memory and network state. Modpack import and export covers in-page previews and export checklists. Target an instance by ID with `ctx.instances.at(id)`.

Game, instances and local mods shows how to launch a world, cancel startup, drag to reorder instances, switch mod versions and restore a mod from the trash.

Download the full repository. Use Node.js 22.13 or newer and run commands in the repository root, the directory containing `api`. No extra dependencies are required.

```sh
node api/sdk/cli.mjs new my-tool hello
node api/sdk/cli.mjs preview my-tool
```

Open the local URL in your terminal. In Portal coordinates, enter `-9 80` and press Enter. The Nether X coordinate is `-1.125` in block `-2`. Choose **Reverse** to convert in the other direction.

Edit the math in `main.js` or the two islands in `lib/portal.js`. The scene uses `ui.scene`. Save to update the preview. For a form with no permissions, start with `node api/sdk/cli.mjs new my-form blank`. Press Ctrl+C to stop the preview. Before sharing, change the ID, name, author and version in `lumina.json`.

```sh
node api/sdk/cli.mjs check my-tool
node api/sdk/cli.mjs pack my-tool
```

Install the generated `<id>.lumina.json` in your project folder. Read offline with `node api/sdk/cli.mjs book --lang en`. Use **Copy for AI** on a method to include its arguments, example and limits.

## 示例 · 範例 · Examples

| Project | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| [hello](examples/hello/) | 传送门坐标换算 | 傳送門座標換算 | Portal coordinates |
| [studio-native](examples/studio-native/) | 重做主界面 | 重做主介面 | Custom home screen |
| [horizon](examples/horizon/) | 按页接管、悬停操作、模组和设置 | 逐頁接管、停留操作、模組和設定 | Page overrides, hover actions, mods and settings |
| [seaglass](examples/seaglass/) | 原生换肤、微光动画和快捷操作 | 原生換膚、微光動畫與快捷操作 | Native styling, glints and shortcuts |
| [appearance](examples/appearance/) | 修改现有外观 | 變更現有外觀 | Restyle the launcher |
| [motion-lab](examples/motion-lab/) | 入场编排，逐帧调整节奏并复制原生 JS | 入場編排，逐格調整節奏並複製原生 JS | Motion Desk, scrub transitions and copy native JS |
| [orbit](examples/orbit/) | 方块星历，预览昼夜与月相并复制 `/time set` | 方塊星曆，預覽晝夜與月相並複製 `/time set` | Daylight, preview the sky and moon phase and copy `/time set` |
| [workbench](examples/workbench/) | 搜索、分页与分行动画 | 搜尋、分頁與逐列動畫 | Search, pagination and staggered rows |
| [instance-kit](examples/instance-kit/) | 检查实例内容 | 檢查實例內容 | Inspect instance content |
| [materials](examples/materials/) | 整理和导出蓝图材料 | 整理並匯出藍圖材料 | Group and export blueprint supplies |
| [server](examples/server/) | 服务器状态、公告和加入 | 伺服器狀態、公告及加入 | Server status, news and join |
| [social](examples/social/) | 访客好友、私信和邀请 | 訪客好友、私訊及邀請 | Guest friends, chat and invites |
| [social-service](examples/social-service/) | 独立的自建服务 | 獨立的自架服務 | Separate self-hosted service |

## AI · JSON

```sh
node api/sdk/cli.mjs docs ctx.game.join --lang zh-CN --json
node api/sdk/cli.mjs docs widgetKit.sceneSearch --lang zh-TW --json
node api/sdk/cli.mjs docs scene.sample --lang en --json
node api/sdk/cli.mjs types LuminaStatus.players --lang zh-CN --json
```

| File | Contents |
| --- | --- |
| [ai/index.json](ai/index.json) | Machine-readable index, examples and libraries |
| [llms.txt](llms.txt) | Entry points for coding assistants |
| [sdk/appearance.d.ts](sdk/appearance.d.ts) | Themes, page assignments, custom frames and shortcuts |
| [sdk/scene.d.ts](sdk/scene.d.ts) | Native layers, collections, popovers and window controls |
| [sdk/motion.d.ts](sdk/motion.d.ts) | Wallpaper motion graph data |
| [sdk/motion.d.mts](sdk/motion.d.mts) | Node authoring helpers |
| [reference/contract.json](reference/contract.json) | Machine-readable vocabulary and budgets |
| [sdk/lumina.d.ts](sdk/lumina.d.ts) | Types for the host, native widgets and layers |
| [sdk/manifest.schema.json](sdk/manifest.schema.json) | Source manifest schema |
| [sdk/LICENSE](sdk/LICENSE) | SDK and API examples · MIT |
| [examples/LICENSE](examples/LICENSE) | Templates, preview artwork including ripples.png and sample service · MIT |
