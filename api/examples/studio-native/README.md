# 霜夜湖畔 · Frostmere

```sh
node api/sdk/cli.mjs new my-lake studio-native
node api/sdk/cli.mjs check my-lake
node api/sdk/cli.mjs pack my-lake
node api/sdk/cli.mjs preview my-lake
```

| 简体中文 | 繁體中文 | English |
| --- | --- | --- |
| [重做玻璃材质](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-CN&demo=studio-native) | [重做玻璃材質](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-TW&demo=studio-native) | [Edit glass](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=en&demo=studio-native) |

## 简体中文

在仓库根目录运行上方命令。本地预览使用模拟实例，点击「启动游戏」只显示请求。安装到启动器后，整页由 Slint 绘制。

- 点玻璃栏左侧的实例名切换游戏，每页显示三个实例。面板下方可新建或导入。没有实例时，这两个操作直接出现在首页。
- 右侧按钮启动当前实例。运行中的实例不能重复启动。打开首页或点「落雪」时，雪花飘落，微光沿底栏上沿扫过一次。系统开启减少动效后，按钮和动效一起隐藏。
- 在 `main.js` 的 `toolbar()`、`dock()` 和 `picker()` 中分别修改顶部工具、底栏与实例列表。`ui.scene` 按数组顺序绘制图层，后画的在上面。`hit()` 将图标和文字合并为一个可点击区域。
- 用自己的 16∶9 图片替换 `assets/frostmere.png`。`cover` 居中裁切，重要景物宜放在中央。`glass`、`button`、`drawer` 和 `menu` 的玻璃折射已预先绘入贴图，改变背景后可同步替换这四张 PNG。`glint.png` 只负责上沿的微光。
- `instances.read` 读取实例。点击后，`instances.select` 按上次显示的 ID 选用，`game.launch` 仅请求启动当前实例。示例不联网，不定时刷新。

## 繁體中文

在儲存庫根目錄執行上方指令。本機預覽使用模擬實例，點選「啟動遊戲」只會顯示請求。安裝到啟動器後，整頁由 Slint 繪製。

- 點選玻璃列左側的實例名稱切換遊戲，每頁顯示三個實例。面板下方可新增或匯入。沒有實例時，兩個操作會直接出現在首頁。
- 右側按鈕啟動目前實例。執行中的實例無法重複啟動。開啟首頁或點選「落雪」時，雪花飄落，微光沿底列上緣掃過一次。系統開啟減少動效後，按鈕和動效會一起隱藏。
- 在 `main.js` 的 `toolbar()`、`dock()` 和 `picker()` 中分別修改頂端工具、底列與實例清單。`ui.scene` 依陣列順序繪製圖層，後畫的在上方。`hit()` 讓圖示與文字共用一個可點選區域。
- 使用自己的 16∶9 圖片替換 `assets/frostmere.png`。`cover` 會置中裁切，重要景物宜放在中央。`glass`、`button`、`drawer` 和 `menu` 的玻璃折射已預先繪入貼圖，更換背景時可一併替換這四張 PNG。`glint.png` 只負責上緣的微光。
- `instances.read` 讀取實例。點選後，`instances.select` 依上次顯示的 ID 選用，`game.launch` 僅請求啟動目前實例。範例不連網，不定時重新整理。

## English

Run the commands above from the repository root. Local preview uses simulated instances and logs Play requests. The launcher renders the entire page in Slint.

- Click the instance name to switch games. Each page shows up to three instances. Create and import actions appear below the list, or directly on the home screen when the library is empty.
- Play starts the selected instance. It stays disabled while that instance is running. Opening the page or pressing Snow plays one snowfall and a glint across the top of the bar. Reduced motion skips both effects and hides Snow.
- Edit `toolbar()`, `dock()` and `picker()` in `main.js` to change the top controls, bottom bar and instance list. `ui.scene` draws layers from back to front in array order. `hit()` gives an icon and its caption a single click target.
- Replace `assets/frostmere.png` with a 16∶9 image. Keep important details near the center for `cover` cropping. The glass refraction is pre-rendered into `glass`, `button`, `drawer` and `menu`. Replace those four PNGs to match a new background. `glint.png` supplies the moving highlight.
- `instances.read` loads the library. On click, `instances.select` uses the ID shown in the previous view and `game.launch` requests a launch for the current instance only. The example uses no network calls or refresh timers.

## 复用动效 · 重複使用動效 · Reuse the animation

将 `lib/tide.js` 复制到项目的 `lib/` 目录。下例只需 `ui.scene` 权限。

將 `lib/tide.js` 複製到專案的 `lib/` 目錄。下例只需 `ui.scene` 權限。

Copy `lib/tide.js` into your project's `lib/` folder. This snippet only needs `ui.scene`.

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  const tide = lumina.use("tide");
  const snow = ctx.motion.reduced ? [] : tide.snow(640, 360);
  const moon = scene.box(299, 89, 42, 42, { fill: "#F7FCFF" });
  return ui.scene([moon, snow], { width: 640, height: 360, background: "#101F3A" });
}
```

MIT © 2026 JaredChou · Code and original artwork
