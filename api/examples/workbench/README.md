# Workbench · 模组工作台 · 模組工作臺

```sh
node api/sdk/cli.mjs new my-list workbench
node api/sdk/cli.mjs preview my-list
```

## 简体中文

从仓库根目录执行命令。打开终端显示的本机地址，点「已停用」，应该只看到 `Lantern-Trails.jar.disabled`。切回「全部」，输入 `boats` 后按回车，应只剩 `Boats.jar`。

### 改成自己的列表

1. 删除示例的 `ctx.content.list("mods")`，改为读自己的数据。每项只需 `name`、`enabled` 和 `bytes`。大小未知时填 `null`。
2. 改 `tabs` 与 `results` 中的筛选条件。保留输入框 ID `q` 和分页 ID `list`，就能复用现有的事件处理。
3. 在 `enter` 中调整位移与透明度。每行共用一条轨迹。`cascade` 的第三个参数控制相邻两行的开始间隔，单位为毫秒。
4. 换掉 ID、名称和作者。如果不再读取实例或本地内容，删除对应调用和权限。

示例只读当前实例的文件摘要。点击「打开模组页」会进入启动器的管理页。预览中的文件和操作均为模拟。

## 繁體中文

從儲存庫根目錄執行指令。開啟終端機顯示的本機位址，按「已停用」，應只看到 `Lantern-Trails.jar.disabled`。切回「全部」，輸入 `boats` 後按 Enter，應只剩 `Boats.jar`。

### 改成自己的清單

1. 將 `ctx.content.list("mods")` 換成自己的資料來源。每項只需 `name`、`enabled` 及 `bytes`。大小未知時填 `null`。
2. 修改 `tabs` 及 `results` 的篩選條件。保留輸入框 ID `q` 和分頁 ID `list` 就能沿用事件處理。
3. 在 `enter` 調整位移和不透明度。每列共用一條軌跡。`cascade` 的第三個參數控制相鄰兩列的進場間隔，以毫秒計。
4. 更換 ID、名稱和作者。若不再讀取實例或本機內容，請移除對應呼叫和權限。

範例只讀取目前實例的檔案摘要。按「開啟模組頁」會前往啟動器的管理頁。預覽中的檔案及操作均為模擬。

## English

Run the commands at the repository root. Open the local URL in the terminal and choose **Disabled**. Only `Lantern-Trails.jar.disabled` should remain. Return to **All**, enter `boats` and press Enter. Expect only `Boats.jar`.

### Adapt the list

1. Replace `ctx.content.list("mods")` with your own data. Each item needs `name`, `enabled` and `bytes`. Use `null` for an unknown size.
2. Update `tabs` and the `results` filter. Keep `q` and `list` as the input and pager IDs to reuse the event handlers.
3. Adjust translation and opacity in `enter`. Each row shares a single track. The third argument of `cascade` sets the interval between rows in milliseconds.
4. Replace the ID, name and author. Remove the corresponding calls and permissions if you no longer need instances or local content.

The example only reads file summaries for the selected instance. **Open Mods** opens the launcher’s management page. Files and actions in preview are simulated.

## Commands

```sh
node api/sdk/cli.mjs types WidgetArea --json
node api/sdk/cli.mjs docs widgetKit.sceneSearch --json
node api/sdk/cli.mjs docs timelineKit.cascade --json
node api/sdk/cli.mjs check my-list
node api/sdk/cli.mjs pack my-list
```
