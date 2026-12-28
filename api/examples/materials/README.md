# Build supplies · 备料清单 · 備料清單

```sh
node api/sdk/cli.mjs new my-supplies materials
node api/sdk/cli.mjs preview my-supplies
```

## 简体中文

- **打开**　在启动器里先打开蓝图的材料清单，再从顶部导航进入备料清单。直接进入或切换实例后，共享清单为空。上面的预览命令使用模拟材料。
- **备货**　按名称或方块 ID 查找。来源超过一个时，用左右按钮切换来源。每组默认 64 个，点击可改为 16 或 1。每个潜影盒按 27 格估算。例如 1859 个可堆叠至 64 的方块，需要 1 盒、2 组和 3 个。顶部先按材料分别计算未备齐的格数，再合计混装所需的盒数。格子图显示最后一盒的占用情况。
- **导出**　手动勾选备齐的材料。要打印采购单，开启「只看未齐」后导出。导出包含当前筛选结果，超过 65,536 字符时按钮改为「导出本页」。离开本页会清空勾选和堆叠设置。
- **改造**　`main.js` 用 `ctx.blueprints.materials()` 读取 `id`、`name` 和 `count`。接口不提供背包数量或堆叠上限。在 `packing` 修改换算，在 `icon` 映射自己的 PNG，在 `report` 调整导出格式。`ctx.state.marks` 用一位数字同时保存堆叠选项和勾选状态。

## 繁體中文

- **開啟**　在啟動器中先開啟藍圖的材料清單，再從頂端導覽列進入備料清單。直接進入或切換實例後，共用清單為空。上方的預覽指令會使用模擬材料。
- **備貨**　依名稱或方塊 ID 尋找。來源超過一個時，用左右按鈕切換來源。每組預設 64 個，按一下可改為 16 或 1。每個界伏盒以 27 格估算。例如 1859 個可堆疊至 64 的方塊，需要 1 盒、2 組和 3 個。頂端先依材料分別計算未備齊的格數，再合計混裝所需的盒數。格子圖顯示最後一盒的占用情形。
- **匯出**　手動勾選備齊的材料。要列印採購單，開啟「只看未齊」後匯出。匯出包含目前篩選結果，超過 65,536 字元時按鈕會改為「匯出本頁」。離開本頁會清除勾選及堆疊設定。
- **改造**　`main.js` 用 `ctx.blueprints.materials()` 讀取 `id`、`name` 和 `count`。介面不提供背包數量或堆疊上限。在 `packing` 修改換算，在 `icon` 對應自己的 PNG，在 `report` 調整匯出格式。`ctx.state.marks` 用一位數字同時保存堆疊選項及勾選狀態。

## English

- **Open** a blueprint's materials, then choose Build supplies from the top bar. A direct visit or an instance change leaves the shared list empty. The preview commands use simulated materials.
- **Pack** by searching for a name or block ID. If several sources are present, use the arrows to switch between them. Click the stack size to cycle through 64, 16 and 1. Each shulker box holds 27 slots. For example, 1,859 blocks at 64 per stack take one full box, two stacks and three loose blocks. The header rounds up slots for each unchecked material, then combines those slots into boxes. The grid shows the last box.
- **Export** the filtered list after checking off the materials you have. Choose **Still needed** for a shopping list. Above 65,536 characters, the button changes to **Export page**. Checks and stack choices reset when you leave.
- **Adapt** `main.js`. The `ctx.blueprints.materials()` result includes `id`, `name` and `count`. Inventory counts and stack limits are unavailable. Edit `packing` for estimates, `icon` for PNG mappings and `report` for the export format. Each digit in `ctx.state.marks` stores a stack choice and a checkmark.

```sh
node api/sdk/cli.mjs docs ctx.blueprints.materials --json
node api/sdk/cli.mjs check my-supplies
node api/sdk/cli.mjs pack my-supplies
```
