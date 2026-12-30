# 澄海 · Seaglass

```sh
node api/sdk/cli.mjs new my-theme seaglass
node api/sdk/cli.mjs check my-theme
node api/sdk/cli.mjs pack my-theme seaglass.lumina.json
```

## 简体中文

在仓库根目录运行。将 `seaglass.lumina.json` 导入社区扩展，选「安装并应用」使用整套外观和快捷操作，或稍后单独点「应用外观」。保留原有布局、实例操作和启动功能。这个主题只申请 `appearance`，没有脚本或独立页面。

用整窗预览壁纸，最小 820 × 480，默认 900 × 560，宽 1080 × 680。顶栏也参与换肤。

| 想改什么 | 在项目中改哪里 |
| --- | --- |
| 海湾壁纸 | 替换根目录的 `wallpaper.png`。用 `appearance.background.alignX` 调整横向裁剪 |
| 主卡的薄边 | 在 `lumina.json` 的 `appearance.parts.hero.normal` 缩小 `range`。背景太亮时增加 `protection` |
| 选中实例 | `appearance.parts.instance.selected.tint` 最后两位控制不透明度 |
| 模组搜索和设置 | `appearance.pages.modSearch` 与 `appearance.pages.settings` 分别调整面板 |
| 水面微光 | `appearance.motion.layers` 两层共用 `assets/glimmer.png`。换底图后按新构图调整 `rect` 的左、上、宽、高比例 |

用「选择壁纸」覆盖海湾图时，原图上的微光会隐藏。点「还原壁纸」可同时恢复海湾图和微光。

点击展开实例栏，悬停某行查看操作，点击外部收起。`contributes.bindings` 可在「快捷操作」逐项启用，或点「应用全部操作」。启用后右键账号打开所选衣橱，右键标志进入设置，双击实例查看概览，右键版本标签查找模组，中键底栏查看任务。停用这些操作会保留外观。

可选。想悬停展开整栏、移开收起，把 `appearance.instanceRail` 的值改为以下一行。

`{"expand":"hover","collapse":"leave","wheel":"auto","overlay":"floating"}`

「原生换肤 → 四格水纹素材」提供[水纹图集](../../art/ripples.png)，配置见「动态壁纸」。微光分别请求 12 和 10 FPS，仍受玩家设置和可见面积限制。

改完检查并重新打包。在启动器内换图和缩放窗口，核对文字、选中态和边缘。发布改版前更换 ID、名称和作者，保留 [MIT 许可](../LICENSE)。

## 繁體中文

在儲存庫根目錄執行。將 `seaglass.lumina.json` 匯入社群擴充功能，選取「安裝並套用」使用整套外觀及快捷操作，或稍後單獨點選「套用外觀」。保留原有配置、實例操作與啟動功能。這個佈景主題只要求 `appearance`，沒有指令碼或獨立頁面。

以整個視窗預覽桌布，最小 820 × 480，預設 900 × 560，寬 1080 × 680。頂列也會套用佈景主題。

| 想修改的項目 | 專案中的位置 |
| --- | --- |
| 海灣桌布 | 取代根目錄的 `wallpaper.png`。用 `appearance.background.alignX` 調整水平裁切 |
| 主卡薄邊 | 在 `lumina.json` 的 `appearance.parts.hero.normal` 縮小 `range`。背景太亮時提高 `protection` |
| 選取實例 | `appearance.parts.instance.selected.tint` 最後兩碼控制不透明度 |
| 模組搜尋與設定 | `appearance.pages.modSearch` 和 `appearance.pages.settings` 分別調整面板 |
| 水面微光 | `appearance.motion.layers` 兩層共用 `assets/glimmer.png`。換底圖後依新構圖調整 `rect` 的左、上、寬、高比例 |

以「選擇桌布」覆蓋海灣圖時，原圖上的微光會隱藏。點選「還原桌布」可同時恢復海灣圖與微光。

點選展開實例列，將游標停在某列查看操作，點選外部收合。`contributes.bindings` 可在「快捷操作」逐項啟用，或點選「套用全部操作」。啟用後右鍵點選帳號開啟所選衣櫥，右鍵點選標誌進入設定，按兩下實例查看總覽，右鍵點選版本標籤尋找模組，中鍵點選底列查看工作。停用操作會保留外觀。

選用。若要停留時展開整列、移開時收合，請將 `appearance.instanceRail` 的值改為以下這行。

`{"expand":"hover","collapse":"leave","wheel":"auto","overlay":"floating"}`

「原生換膚 → 四格水紋素材」提供[水紋圖集](../../art/ripples.png)，設定見「動態桌布」。微光分別要求 12 和 10 FPS，仍受玩家設定與可見面積限制。

修改後檢查並重新封裝。在啟動器內換圖和縮放視窗，核對文字、選取狀態和邊緣。發佈改版前更換 ID、名稱和作者，保留 [MIT 授權](../LICENSE)。

## English

Run the commands at the repository root. Import `seaglass.lumina.json` under Community extensions, then choose Install and apply for the theme and shortcuts, or enable just the style later. Lumina keeps its layout, instance controls and launch behavior. The only permission is `appearance`. No script or separate tab is needed.

Preview the full window including the top bar. Use 820 × 480 for minimum, 900 × 560 for default and 1080 × 680 for wide.

| To change | Edit |
| --- | --- |
| Wallpaper | Replace the root `wallpaper.png`. Adjust horizontal cropping with `appearance.background.alignX` |
| Home card rim | Lower `range` in `appearance.parts.hero.normal` in `lumina.json`. Raise `protection` on bright backgrounds |
| Selected instance | The last two digits of `appearance.parts.instance.selected.tint` control opacity |
| Add mods and Settings | Change their panels separately under `appearance.pages.modSearch` and `appearance.pages.settings` |
| Water glints | Both `appearance.motion.layers` share `assets/glimmer.png`. Adjust `rect` as fractions of the new background’s width and height, in left, top, width, height order |

**Choose wallpaper** hides the glints designed for the bundled bay image. **Reset wallpaper** restores both the bay and the glints.

Click to expand the rail, hover a row for actions and click outside to close. Apply entries from `contributes.bindings` individually or together under Shortcuts. Once enabled, right-click the account for the chosen wardrobe or the logo for Settings. Double-click an instance for Overview, right-click the version to find mods or middle-click the status bar for Tasks. Disabling shortcuts keeps the theme.

For optional hover expansion and collapse on leave, replace `appearance.instanceRail` with this line.

`{"expand":"hover","collapse":"leave","wheel":"auto","overlay":"floating"}`

See *Native themes → Four-frame ripple sheet* for the [ripple sheet](../../art/ripples.png) and *Wallpaper motion* for its graph. The glints request 12 and 10 FPS, subject to the player’s cap and visible area.

Check and repack. Change the image and resize the launcher to verify labels, selected states and edges. Set your own ID, name and author before publishing and keep the [MIT license](../LICENSE).
