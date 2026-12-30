# 方块星历 · 方塊星曆 · Daylight

<details>
<summary>目录 · 目錄 · Contents</summary>

- [简体中文](#简体中文)
- [繁體中文](#繁體中文)
- [English](#english)
- [运行 · 執行 · Run](#run)
- [复用 · 重複使用 · Reuse](#reuse)

</details>

## 简体中文

在 Minecraft Java 版主世界选一个拍摄时刻。画面是离线绘制的湖畔场景，天气、光影包和自定义时钟会影响游戏中的实际效果。

1. 拖动时间轴后松开，或点下方的时刻。每天从 06:00 开始，最后一刻是次日 05:59。拖动以 10 刻为一步，输入「日内刻数」可精确到 1 刻。
2. 用加减按钮或输入框选世界天数，按回车确认。第 0 天是满月，月相每 8 天重复。点「预演一天」，三角游标用 8 秒走完一圈，原选择不变。系统减少动效时仍可手动选时刻。
3. 点「复制时间指令」。浏览器预览只写入本页的模拟剪贴板，桌面版直接复制。在有指令权限的主世界里粘贴并执行，世界天数也会一起改变。示例不会读取存档、连接服务器或执行指令。

**示例**　世界天数填 1，日内刻数填 18200。界面显示 00:12，复制得到 `/time set 42200`。计算方式是 `1 × 24000 + 18200`。若要保留世界天数，请先填入游戏中的当前天数。

**改造入口**　`sample()` 计算日月位置和晨昏亮度。`sky()` 用同一批时间点驱动日轨、天空和山水。`moon()` 同时画夜空与图例的月相。替换 `assets/` 里的图片时，请让三张前景保持相同尺寸和透明轮廓。静态选时只取一个时刻，按预演才生成完整关键帧。

## 繁體中文

在 Minecraft Java 版主世界選一個拍攝時刻。畫面是離線繪製的湖畔場景，天氣、光影包和自訂時鐘會影響遊戲中的實際效果。

1. 拖曳時間軸後放開，或按下方的時刻。每天從 06:00 開始，最後一刻是隔日 05:59。滑桿每次移動 10 刻，輸入「當日刻數」可精確到 1 刻。
2. 用加減按鈕或輸入框選世界天數，按 Enter 確認。第 0 天是滿月，月相每 8 天重複。按「預演一天」，三角游標用 8 秒走完一圈，原選擇不變。系統減少動態效果時仍可手動選時刻。
3. 按「複製時間指令」。瀏覽器預覽只寫入此頁的模擬剪貼簿，桌面版直接複製。在有指令權限的主世界裡貼上並執行，世界天數也會一起改變。範例不會讀取存檔、連線至伺服器或執行指令。

**範例**　世界天數填 1，當日刻數填 18200。介面顯示 00:12，複製得到 `/time set 42200`。計算方式是 `1 × 24000 + 18200`。若要保留世界天數，請先填入遊戲中的目前天數。

**修改入口**　`sample()` 計算日月位置和晨昏亮度。`sky()` 用同一批時間點驅動日軌、天空和山水。`moon()` 同時畫出夜空與圖例的月相。替換 `assets/` 裡的圖片時，請讓三張前景保持相同尺寸和透明輪廓。靜態選時只取一個時刻，按預演才會產生完整關鍵影格。

## English

Plan a shot for the Minecraft Java Edition Overworld. The lake is an offline illustration. Weather, shaders and custom clocks can change the result in game.

1. Drag and release the slider or pick a time below it. A day runs from 06:00 to just before the next 06:00. The slider moves in 10-tick steps. Enter an exact value in **Ticks in day**.
2. Adjust **World day** with the buttons or type a number and press Enter. Day 0 has a full moon. The phases repeat every eight days. **Preview day** moves the triangular cursor through one cycle in eight seconds and keeps your selection. Manual selection works with reduced motion.
3. Select **Copy time command**. The browser preview writes to its own simulated clipboard. The desktop app copies directly. Paste and run it in an Overworld where you have permission to use commands. Running it also sets the world day. The extension never reads saves, contacts a server or runs the command.

**Example**　Day 1 and tick 18200 give 00:12 and `/time set 42200`, since `1 × 24000 + 18200 = 42200`. To preserve your world's day, enter the current day from your game first.

**Customize**　`sample()` calculates celestial positions and light levels. `sky()` uses the same timestamps for the sun, moon, sky and terrain. `moon()` draws both the moon and the legend. Keep the three foreground PNGs in `assets/` aligned with matching transparency. A still needs one sample. Only the preview button builds the full track.

| 参数 · 參數 · Parameter | 值 · 值 · Value |
| --- | --- |
| `day` | 0–698 |
| `tick` | 0–23999 |
| 06:00 / 12:00 / 18:00 / 00:00 | 0 / 6000 / 12000 / 18000 |
| 总刻数 · 總刻數 · Absolute ticks | `day * 24000 + tick` |
| 权限 · 權限 · Permissions | `ui.scene`, `clipboard.write` |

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

| 文件 · 檔案 · File | 可复用功能 · 可重複使用的功能 · Reusable helpers |
| --- | --- |
| [curve.js](lib/curve.js) | 轨迹与节奏 · 軌跡與節奏 · Paths and timing |
| [color.js](lib/color.js) | 颜色混合与对比度 · 顏色混合與對比度 · Mixing and contrast |
| [layout.js](lib/layout.js) | 图层排列 · 圖層排列 · Layer layout |
| [data.js](lib/data.js) | 数据分组与统计 · 資料分組與統計 · Grouping and statistics |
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

## 参考 · 參考 · References

- [Minecraft Wiki · Daylight cycle](https://minecraft.wiki/w/Daytime)
- [Minecraft Java Edition 26.1 · Changes to time](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-1)
