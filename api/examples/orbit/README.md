# 星轨 · 星軌 · Orbit

<details>
<summary>目录 · 目錄 · Contents</summary>

- [简体中文](#简体中文)
- [繁體中文](#繁體中文)
- [English](#english)
- [运行 · 執行 · Run](#run)
- [复用 · 重複使用 · Reuse](#reuse)

</details>

## 简体中文

试着比较同一时刻彗星在不同节奏下的位置。选择「八字」和「线性」，把时长设为 4 秒，先点 1 秒再点 3 秒。彗星分别出现在右环和左环。换成「减速」，同一时刻的位置就会改变。点「重播」从头看完整轨迹。

- 时间轴的五个按钮对应总时长的 0%、25%、50%、75% 和 100%。选中后会定格，调整轨迹、节奏、颜色或时长仍停在同一百分比。
- 「减少动效」开启时仍能逐点查看。启动器要求减少动效时，示例会锁定静态预览。「重置」保留减少动效的选择。
- 轨迹长度和峰值速度取自彗星中心连续 56 段的位移和时间，单位为逻辑像素和逻辑像素每秒。它们用于比较动画，窗口布局和采样精度会影响读数。

这个示例只申请 `ui.scene`。它离线运行，关闭页面后参数清空。想改造示例，先修改 `path(t)` 里的轨迹、`pace` 的时间曲线或 `accents` 的颜色。同一条轨迹同时驱动彗星、尾迹、参考点和读数。四个工具库可分别引入，复制文件时请保留 MIT 许可。

## 繁體中文

試著讓彗星在相同的時間點出現在不同位置。選擇「八字」和「線性」，把時長設為 4 秒，先按 1 秒再按 3 秒。彗星分別出現在右環和左環。改成「減速」，同一時刻的位置就會改變。按「重播」從頭看完整軌跡。

- 時間軸的五個按鈕對應總時長的 0%、25%、50%、75% 和 100%。選取後會定格，調整軌跡、節奏、顏色或時長仍停在同一百分比。
- 開啟「減少動效」後仍能逐點查看。啟動器要求減少動效時，範例會鎖定靜態預覽。「重設」保留減少動效的選擇。
- 軌跡長度和峰值速度取自彗星中心連續 56 段的位移和時間，單位為邏輯像素和每秒邏輯像素。這些數字用於比較動畫，視窗配置和取樣精度會影響讀數。

這個範例只申請 `ui.scene`。它離線執行，關閉頁面後參數會清空。想改造範例，可先修改 `path(t)` 裡的軌跡、`pace` 的時間曲線或 `accents` 的顏色。同一條軌跡同時驅動彗星、尾跡、參考點和讀數。四個函式庫可分別引入，複製檔案時請保留 MIT 授權。

## English

Compare two poses at the same point in time. Choose **Figure 8** and **Linear** with a duration of 4 seconds. Select 1 s, then 3 s to see the comet in opposite loops. Switch to **Coast** to see how the position changes at the same time. **Replay** starts the full animation again.

- The five timeline buttons inspect 0%, 25%, 50%, 75% and 100% of the duration. Changing the path, timing, palette or duration keeps the selected fraction.
- **Reduce motion** keeps the timeline available for still previews. A launcher request for reduced motion takes priority. **Reset** preserves the motion preference.
- Path length and peak speed use the distances and elapsed times of 56 consecutive segments along the comet’s center. The units are logical pixels and logical pixels per second. Layout and sampling affect these animation estimates.

Orbit only requests `ui.scene`, works offline and forgets edits when the page closes. Start by changing the geometry in `path(t)`, the timing function in `pace` or the colors in `accents`. One path drives the comet, tail, guide dots and measurements. Use the four libraries independently and keep the MIT license when copying files.

<a name="run"></a>

## 运行 · 執行 · Run

```sh
node api/sdk/cli.mjs new ../my-orbit orbit
node api/sdk/cli.mjs check ../my-orbit
node api/sdk/cli.mjs pack ../my-orbit
node api/sdk/cli.mjs preview ../my-orbit
```

<a name="reuse"></a>

## 复用 · 重複使用 · Reuse

| 文件 · 檔案 · File | 示例中的用途 · 範例中的用途 · Use in Orbit |
| --- | --- |
| [curve.js](lib/curve.js) | 轨迹与节奏 · 軌跡與節奏 · Paths and timing |
| [color.js](lib/color.js) | 尾迹渐变与前景选色 · 尾跡漸層與前景選色 · Tail gradients and foreground colors |
| [layout.js](lib/layout.js) | 时间轴与按钮排列 · 時間軸與按鈕排列 · Timeline and button layout |
| [data.js](lib/data.js) | 路程与速度统计 · 路程與速度統計 · Distance and speed statistics |
| [LICENSE](../LICENSE) | 许可 · 授權 · MIT |

`ui.scene` + `curveKit` + `colorKit`

```sh
node api/sdk/cli.mjs add ../my-project curve
node api/sdk/cli.mjs add ../my-project color
```

`main.js`

```js
/** @param {LuminaContext} ctx */
function main(ctx) {
  const center = { x: 180, y: 112 };
  const path = curveKit.orbit(center, 120, 66, 360, -35);
  const offset = curveKit.offset(path, center);
  const frames = scene.sample(2400, offset, { steps: 40 });
  const fill = colorKit.mix("#79E7D1", "#C9B2FF", 0.25);
  return ui.scene([
    scene.circle(center.x, center.y, 22, { fill: "#FFB873" }),
    scene.circle(center.x, center.y, 9, { fill, frames })
  ], { width: 360, height: 224, background: "#08111F" });
}
```
