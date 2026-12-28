# Workbench · 模组工作台 · 模組工作臺

```sh
node api/sdk/cli.mjs new my-list workbench
node api/sdk/cli.mjs preview my-list
```

## 简体中文

在仓库根目录运行命令。预览使用模拟数据。

1. 输入 `fabric api` 并按回车，两个词会同时匹配 `Fabric-API.jar`。也可以把模组名和版本号一起输入。
2. 清空搜索，选「已停用」。点文件名查看全名、大小和状态。空间足够时还能看到该文件在已知模组大小中的占比，以及近似名称或其他大文件。点「名称 ↑」切换到按大小排序。
3. 「近似文件名」会忽略 `.jar`、`.jar.disabled` 和常见的版本后缀。例如 `Lights-1.2.jar` 和 `Lights-1.3.jar` 会被归到一组。这个判断只看名称，无法确认冲突或文件内容是否相同。

### 改成自己的列表

- `main.js` 的 `ctx.content.list("mods")` 读取当前实例。替换数据源时，保留每项的 `name`、`enabled` 和 `bytes`。大小未知时传 `null`。
- 在 `family` 调整分组，在 `results` 调整检索。`q` 和 `q.submit` 分别处理回车与搜索按钮。`list.prev` 和 `list.next` 翻页时保留未提交的输入。
- `widgetKit.sceneSearch` 和 `widgetKit.scenePager` 负责控件。`timelineKit.cascade` 让每行晚 34 毫秒进入。`ctx.motion.reduced` 开启时直接显示结果。
- 将 `assets/gear.png` 换成自己的透明插图。发布前修改 `lumina.json` 并移除不用的权限。示例不会改动文件，「打开模组页」会转到启动器的管理页。

## 繁體中文

在儲存庫根目錄執行指令。預覽使用模擬資料。

1. 輸入 `fabric api` 並按 Enter，兩個詞會一起比對到 `Fabric-API.jar`。也可以同時輸入模組名稱與版本號。
2. 清除搜尋，選「已停用」。按檔名查看完整名稱、大小與狀態。空間足夠時還會顯示該檔案在已知模組大小中的占比，以及相似名稱或其他大檔案。按「名稱 ↑」切換為依大小排序。
3. 「相似檔名」會忽略 `.jar`、`.jar.disabled` 及常見的版本後綴。例如 `Lights-1.2.jar` 和 `Lights-1.3.jar` 會分在同一組。這項判斷只看名稱，無法確認衝突或檔案內容是否相同。

### 改成自己的清單

- `main.js` 的 `ctx.content.list("mods")` 讀取目前實例。替換資料來源時，保留每項的 `name`、`enabled` 和 `bytes`。大小未知時傳 `null`。
- 在 `family` 調整分組，在 `results` 調整搜尋。`q` 和 `q.submit` 分別處理 Enter 和搜尋按鈕。`list.prev` 和 `list.next` 翻頁時會保留尚未送出的輸入。
- `widgetKit.sceneSearch` 和 `widgetKit.scenePager` 提供控制項。`timelineKit.cascade` 讓每列晚 34 毫秒進場。開啟 `ctx.motion.reduced` 時直接顯示結果。
- 將 `assets/gear.png` 換成自己的透明插圖。發佈前修改 `lumina.json` 並移除不用的權限。範例不會更動檔案，「開啟模組頁」會前往啟動器的管理頁。

## English

Run the commands at the repository root. The preview uses simulated files.

1. Enter `fabric api` and press Enter. Both words match `Fabric-API.jar`. You can also combine a mod name and a version number.
2. Clear the search and choose **Disabled**. Select a filename to inspect its full name, size and status. When space permits, the detail view also compares disk usage with other mods and lists similarly named or large files. Choose **Name ↑** to put the largest files first.
3. **Similar names** ignores `.jar`, `.jar.disabled` and common version suffixes. For example, it groups `Lights-1.2.jar` with `Lights-1.3.jar`. Names alone cannot establish a conflict or prove that two files are identical.

### Adapt the list

- Replace `ctx.content.list("mods")` in `main.js`. Keep `name`, `enabled` and `bytes` on each row. Use `null` for an unknown size.
- Change `family` to adjust groups and `results` to change search. Enter sends `q` and the search button sends `q.submit`. Paging with `list.prev` and `list.next` preserves unsubmitted edits.
- `widgetKit.sceneSearch` and `widgetKit.scenePager` provide the controls. `timelineKit.cascade` delays each row by 34 ms. Reduced motion shows the final state immediately.
- Replace `assets/gear.png` with your own transparent illustration. Update `lumina.json` and remove unused permissions before publishing. This example reads file summaries. **Open Mods** takes you to the launcher's management page.

## Commands

```sh
node api/sdk/cli.mjs types WidgetArea --json
node api/sdk/cli.mjs docs widgetKit.sceneSearch --json
node api/sdk/cli.mjs docs timelineKit.cascade --json
node api/sdk/cli.mjs check my-list
node api/sdk/cli.mjs pack my-list
```
