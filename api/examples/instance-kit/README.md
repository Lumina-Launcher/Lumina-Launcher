# Instance check · 实例预检 · 實例預檢

```sh
node api/sdk/cli.mjs new my-check instance-kit
node api/sdk/cli.mjs preview my-check
```

## 简体中文

1. 在启动器首页选择实例，进入预检。切换模组、资源包、光影或存档，按名称搜索，或开启「只看已禁用」。
2. 选择「重新扫描」，然后打开「变动」。对比范围是整个当前目录，包含新增、移除、大小或启用状态的变化。改名会计为一次移除和一次新增。示例不读取文件内容，也不判断兼容性。
3. 回到文件列表，导出筛选结果或启动游戏。切换实例后会丢弃旧按钮操作。预览使用模拟文件，启动和导出只产生预览事件。

### 改造要点

- `main.js` 的 `read` 每次读取一个目录。打开和重新扫描各发出四次请求。缓存命中时翻页和查找不再读取。
- `compare` 对照上次缓存。每个目录显示完整统计和至多六条变动，长文件名会减少可显示条数。没有可比较的旧清单时，「变动」不可用。
- `ctx.state` 上限为 64 KiB，其中目录缓存最多占 44 KiB。无法缓存的目录在翻页或筛选时单独读取，导出按钮会明确显示「导出本页」。
- 在 `design` 修改布局、配色和 `assets/ridge.png` 的显示方式。去掉启动按钮和 `ctx.game.launch()` 时，同时移除 `game.launch` 权限。

## 繁體中文

1. 在啟動器首頁選擇實例，進入預檢。切換模組、資源包、光影或存檔，依名稱搜尋，或開啟「僅看已停用」。
2. 選「重新掃描」，再開啟「變動」。比對範圍是整個目前目錄，包含新增、移除、大小或啟用狀態的變化。重新命名會計為一次移除與一次新增。範例不讀取檔案內容，也不判斷相容性。
3. 返回檔案清單，匯出篩選結果或啟動遊戲。切換實例後會捨棄舊按鈕操作。預覽使用模擬檔案，啟動及匯出僅產生預覽事件。

### 改造重點

- `main.js` 的 `read` 每次讀取一個目錄。開啟及重新掃描各發出四次請求。有快取時，翻頁及搜尋不再讀取。
- `compare` 比對上次快取。每個目錄顯示完整統計和最多六筆變動，長檔名可能讓顯示筆數減少。沒有可比對的舊清單時，「變動」無法使用。
- `ctx.state` 上限為 64 KiB，其中目錄快取最多佔 44 KiB。無法快取的目錄在翻頁或篩選時個別讀取，匯出按鈕會明確顯示「匯出本頁」。
- 在 `design` 修改版面、配色及 `assets/ridge.png` 的顯示方式。移除啟動按鈕及 `ctx.game.launch()` 時，一併移除 `game.launch` 權限。

## English

1. Choose an instance on Home. In Instance check, switch between mods, resource packs, shaders and worlds. Search by name or select **Disabled only**.
2. Choose **Rescan**, then **Changes**. The comparison covers the entire selected folder. It checks additions, removals, sizes and enabled states. A rename counts as a removal and an addition. This example cannot detect compatibility or changes to file contents.
3. Return to files to export the filtered list or launch the game. Switching instances discards the previous click. The preview simulates files, launches and exports.

### Adapt the example

- In `main.js`, `read` loads one folder. Opening and rescanning each use four requests. Cached searches and paging make no further requests.
- `compare` uses the previous snapshot. Each folder shows exact totals and up to six changed entries, fewer for long names. Without a previous snapshot, **Changes** is unavailable.
- Folder snapshots use up to 44 KiB of the 64 KiB `ctx.state` limit. If a folder does not fit, paging and filtering reread that folder alone. The button changes to **Export page**.
- Edit `design` for layout, colors and `assets/ridge.png`. If you remove the launch action and `ctx.game.launch()`, also remove `game.launch` from the manifest.

```sh
node api/sdk/cli.mjs docs ctx.content.list --json
node api/sdk/cli.mjs check my-check
node api/sdk/cli.mjs pack my-check
```
