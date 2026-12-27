# 动效实验室 · 動效實驗室 · Motion Lab

<details>
<summary>目录 · 目錄 · Contents</summary>

- [简体中文](#简体中文)
- [繁體中文](#繁體中文)
- [English](#english)
- [运行 · 執行 · Run](#run)
- [复用 · 重複使用 · Reuse](#reuse)

</details>

## 简体中文

在公开仓库根目录运行下方命令。选择「展扇」「逐浪」或「绽放」，拖动滑块或用加减按钮调整单片时长和相邻纸片的启动间隔。每次调整都会播放一次，默认总时长为 800 + 8 × 60 = 1280 毫秒。「默认值」还原两个参数，「重新播放」保持当前设置。开启「减少动效」或系统要求减少动效时，直接显示最终造型。

只申请 `ui.scene` 来绘制原生图层，不联网，不使用定时刷新，也不保存偏好。要在另一项目中复用，复制 `lib/paper.js` 到项目的 `lib/` 目录，保留 MIT 许可，在清单中声明 `ui.scene`。下方示例让三张卡片依次跃起。

`paper.play` 接收各组图层的最终造型，返回附有原生关键帧的新图层数组。要添加新动效，可在 `poses` 中写一个新函数并将函数名设为 `preset`。进度 `t` 从 0 到 1，位置偏移、缩放和透明度由函数决定，结尾自动回到原位。更改 `ui.scene` 的 `play` 键即可重播。

## 繁體中文

在公開儲存庫根目錄執行下方指令。選擇「展扇」「逐浪」或「綻放」，拖曳滑桿或用加減按鈕調整單片時長和相鄰紙片的啟動間隔。每次調整都會播放一次，預設總時長為 800 + 8 × 60 = 1280 毫秒。「預設值」還原兩個參數，「重新播放」保留目前設定。開啟「減少動效」或系統要求減少動效時，直接顯示最後的造型。

僅申請 `ui.scene` 來繪製原生圖層，不連網、不使用定時重新整理，也不儲存偏好。若要在另一專案重複使用，將 `lib/paper.js` 複製到專案的 `lib/` 目錄，保留 MIT 授權，在資訊清單宣告 `ui.scene`。下方範例讓三張卡片依序躍起。

`paper.play` 接收各組圖層的最終造型，傳回附有原生關鍵影格的新圖層陣列。若要加入新動效，可在 `poses` 中撰寫新函式，並將函式名稱設為 `preset`。進度 `t` 從 0 到 1，位移、縮放和透明度由函式決定，結尾自動回到原位。變更 `ui.scene` 的 `play` 鍵即可重播。

## English

Run the commands below from the public repository root. Choose **Fan**, **Wave** or **Bloom**. Drag a slider or use the plus and minus buttons to change strip duration and start interval. Each change plays one sequence, lasting 800 + 8 × 60 = 1,280 ms by default. **Defaults** resets both numbers and **Replay** repeats the current sequence. **Reduce motion** and the system preference both show the final pose immediately.

Only `ui.scene` is needed for native layers. There are no network calls, refresh timers or saved preferences. To reuse the library, copy `lib/paper.js` into another project's `lib/` directory, retain the MIT license and declare `ui.scene`. The example below lifts three cards in turn.

`paper.play` takes groups of layers in their final positions and returns new layers with native keyframes. To add a custom motion, define a function in `poses` and use its name as `preset`. As progress `t` runs from 0 to 1, the function chooses displacement, scale and opacity. The last frame restores the original pose. Change the `play` key on `ui.scene` to replay.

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

`main.js`

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  if (ctx.event.type === "action" && ctx.event.id === "again") {
    ctx.state.take = (ctx.state.take ?? 0) + 1;
  }
  const cards = ["#3895AA", "#FFA665", "#E46077"].map((fill, i) =>
    scene.box(34 + i * 88, 52, 76, 80, { fill, radius: 12 }));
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
