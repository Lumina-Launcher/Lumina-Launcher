# 晨光港湾 · 晨光港灣 · Daybreak Cove

## 简体中文

在仓库根目录运行下面的命令。预览使用模拟实例，按“启动游戏”只演示请求。修改 `main.js` 里的 `cove` 可换掉海湾，修改 `lib/tide.js` 可调整动效。窄窗口中列表会移到下方。

`ui.scene` 用原生图层绘制首页。`instances.read` 读取列表和当前实例，`instances.select` 切换实例，`game.launch` 在点击后请求启动当前实例。示例不联网，也不使用定时刷新。打开或按“重播”会播放一次，系统减少动效时直接显示最后一帧。

## 繁體中文

在儲存庫根目錄執行下方指令。預覽使用模擬實例，按「啟動遊戲」只會示範請求。修改 `main.js` 的 `cove` 可替換海灣，修改 `lib/tide.js` 可調整動效。視窗較窄時清單會移到下方。

`ui.scene` 用原生圖層繪製首頁。`instances.read` 讀取清單和目前實例，`instances.select` 切換實例，`game.launch` 在點擊後請求啟動目前實例。範例不連網，也不使用定時重新整理。開啟或按「重播」會播放一次，系統減少動效時直接顯示最後一幀。

## English

Run the commands below from the repository root. Preview uses simulated instances, so Play only demonstrates a launch request. Change `cove` in `main.js` to replace the illustration or edit `lib/tide.js` to adjust its movement. Narrow windows stack the list below the artwork.

`ui.scene` draws the native home page. `instances.read` reads the list and current selection, `instances.select` switches instances and `game.launch` requests a launch on click. There are no network calls or refresh timers. The motion plays once on open or Replay. Reduced motion shows the final pose immediately.

```sh
node api/sdk/cli.mjs new my-cove studio-native
node api/sdk/cli.mjs check my-cove
node api/sdk/cli.mjs pack my-cove
node api/sdk/cli.mjs preview my-cove
```

## 复用动效 · 重複使用動效 · Reuse the animation

将 `lib/tide.js` 复制到另一项目的 `lib/` 目录。下例只需 `ui.scene` 权限。

將 `lib/tide.js` 複製到另一專案的 `lib/` 目錄。下例只需 `ui.scene` 權限。

Copy `lib/tide.js` into the other project's `lib/` directory. This example only needs `ui.scene`.

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  const tide = lumina.use("tide");
  const sun = scene.circle(160, 100, 42, { fill: "#FFA659" });
  return ui.scene(tide.rise(sun, 50), { width: 320, height: 200 });
}
```
