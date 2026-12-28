# 入场编排 · 入場編排 · Motion Desk

<details>
<summary>目录 · 目錄 · Contents</summary>

- [简体中文](#简体中文)
- [繁體中文](#繁體中文)
- [English](#english)
- [运行 · 執行 · Run](#run)
- [复用 · 重複使用 · Reuse](#reuse)

</details>

## 简体中文

先用三种实际布局调好入场动效，再把代码放进自己的扩展。岛屿、实例和通知都是本地示例，不会改动游戏文件。

1. 选择「实例」「菜单」或「通知」。默认方向分别是向上、向右、向左。换场景会保留曲线和时间参数。
2. 选「减速」「缓入缓出」或「回弹」。拖动「单项时长」控制每组移动多久，拖动「起始间隔」控制下一组晚多久开始。
3. 时间轴的三条色带对应三组图层。拖动下方滑杆后松开即可定格，按「回放」重看。开启「减少动效」或使用系统减少动效时，仍可手动检查任一时刻。
4. 按「复制代码」。在浏览器预览中先核对内容，再确认复制。将代码保存为新项目的 `main.js`，清单只需 `ui.scene`。有同名素材时会使用原图，否则绘制方块图标。

**接入现有页面**　只复制 `enter(ctx, groups)` 函数。将每项的图标和文字放入同一数组，按入场顺序组成 `groups`。用 `ui.scene(enter(ctx, groups), options)` 返回页面。导出的是完整入场轨道，定格位置不会写入代码。

**看懂数值**　默认每组 560 ms，相邻组间隔 100 ms。三组分别从 0、100、200 ms 开始，最后一组在 760 ms 结束。每层使用 13 个关键帧，合并其他动画时要给它们留出帧数。

## 繁體中文

先用三種實際版面調好入場動態效果，再把程式碼放進自己的擴充功能。島嶼、實例和通知都是本機範例，不會改動遊戲檔案。

1. 選擇「實例」「選單」或「通知」。預設方向分別是向上、向右、向左。切換場景會保留曲線和時間設定。
2. 選「減速」「緩入緩出」或「回彈」。拖曳「單項時長」控制每組移動多久，拖曳「開始間隔」控制下一組晚多久開始。
3. 時間軸的三條色帶對應三組圖層。拖曳下方滑桿後放開即可定格，按「重播」重看。開啟「減少動態效果」或使用系統減少動態效果時，仍可手動檢查任一時刻。
4. 按「複製程式碼」。在瀏覽器預覽中先核對內容，再確認複製。將程式碼儲存為新專案的 `main.js`，資訊清單只需 `ui.scene`。有同名素材時會使用原圖，否則繪製方塊圖示。

**接入現有頁面**　只複製 `enter(ctx, groups)` 函式。將每項的圖示和文字放入同一個陣列，按入場順序組成 `groups`。用 `ui.scene(enter(ctx, groups), options)` 傳回頁面。匯出的是完整入場軌道，定格位置不會寫入程式碼。

**看懂數值**　預設每組 560 ms，相鄰組間隔 100 ms。三組分別從 0、100、200 ms 開始，最後一組在 760 ms 結束。每層使用 13 個關鍵影格，合併其他動畫時請為它們預留影格。

## English

Tune an entrance in three launcher layouts, then use the code in your own extension. The islands, instances and notifications are local samples. They never modify game files.

1. Choose **Instances**, **Menu** or **Notices**. They move up, right and left by default. Switching layouts keeps the easing and timing.
2. Pick **Ease out**, **Smooth** or **Spring**. **Duration** controls how long one group moves. **Stagger** sets the delay between consecutive starts.
3. Each colored bar represents one group. Release the slider below the bars to freeze a pose. Choose **Replay** to see the sequence again. You can inspect poses manually even when the extension or system reduces motion.
4. Choose **Copy code**. In the browser preview, check the text and confirm the copy. Save it as `main.js` in a new project with only `ui.scene` in the permission list. The code uses matching artwork when present and draws block icons otherwise.

**Integrate into an existing page**　Copy just the `enter(ctx, groups)` function. Put each item's icon and label in the same array. Order those arrays in `groups` and return `ui.scene(enter(ctx, groups), options)`. The code always contains the entire entrance, even when you copy from a still.

**Read the timing**　At the defaults of 560 ms per group and 100 ms of stagger, the groups start at 0, 100 and 200 ms and finish by 760 ms. Each animated layer uses 13 frames. Leave enough frames for any other animations on the page.

| 范围 · 範圍 · Scope | 参数 · 參數 · Value |
| --- | --- |
| 编辑器权限 · 編輯器權限 · Editor permissions | `ui.scene`, `clipboard.write` |
| 导出权限 · 匯出權限 · Exported example | `ui.scene` |
| 时长 · 時長 · Duration | 250–1600 ms |
| 间隔 · 間隔 · Stagger | 0–160 ms |
| 总时长 · 總時長 · Total duration | `duration + gap * (groups.length - 1)` |
| 场景上限 · 場景上限 · Scene limits | 768 frames, 10000 ms |

<a name="run"></a>

## 运行 · 執行 · Run

```sh
node api/sdk/cli.mjs new ../my-motion motion-lab
node api/sdk/cli.mjs check ../my-motion
node api/sdk/cli.mjs pack ../my-motion
node api/sdk/cli.mjs preview ../my-motion
```

<a name="reuse"></a>

## 复用 · 重複使用 · Reuse

| 文件 · 檔案 · File | 用途 · Use |
| --- | --- |
| [paper.js](lib/paper.js) | 动效库 · 動效函式庫 · Motion library |
| [LICENSE](../LICENSE) | 许可 · 授權 · MIT |

### 可选动效库 · 選用動態函式庫 · Optional library

把 `lib/paper.js` 放入目标项目的 `lib/` 目录，可另用 `paper.play` 的三种预设。上方导出的代码独立运行，无需此文件。

把 `lib/paper.js` 放到目標專案的 `lib/` 目錄，可另用 `paper.play` 的三種預設。上方匯出的程式碼可獨立執行，不需要此檔案。

Copy `lib/paper.js` into your project's `lib/` folder to use the three additional `paper.play` presets. Code exported from the editor works independently.

`main.js`

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "again") {
    ctx.state.take = (ctx.state.take ?? 0) + 1;
  }
  const cards = ["alpine", "mesa", "grove"].map((name, i) =>
    ctx.assets.has(name)
      ? scene.image(name, 21 + i * 96, 26, 86, 86)
      : scene.text(name, 21 + i * 96, 26, 86, 86, { align: "center", weight: 600 }));
  const layers = lumina.call("paper.play", cards, { preset: "wave", duration: 600, gap: 80 });
  return ui.scene([layers, scene.button("again", "Replay", 104, 154, 112, 36, {
    enabled: !ctx.motion.reduced
  })], { width: 320, height: 210, play: "take." + (ctx.state.take ?? 0) });
}
```

| 参数 · 參數 · Option | 范围 · 範圍 · Values |
| --- | --- |
| `preset` | `fan`, `wave`, `bloom` |
| `duration` | 250–1600 ms |
| `gap` | 0–160 ms |
| `origin` | `{x, y}` · 展扇与绽放的中心 · 展扇與綻放的中心 · Center for Fan and Bloom |
| `reduced` | `true`, `false` |
| `groups` | 1–32 组，共不超过 96 层 · 1–32 組，合計不超過 96 層 · 1–32 groups, up to 96 layers in total |

`lumina.use("paper").plan({ count: 3, duration: 600, gap: 80 }).total` → 总时长 · 總時長 · Total duration (ms)
