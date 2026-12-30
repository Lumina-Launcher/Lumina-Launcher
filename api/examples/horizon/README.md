# 枫渡 · 楓渡 · Emberfall

```sh
node api/sdk/cli.mjs new my-home horizon
node api/sdk/cli.mjs preview my-home
```

## 简体中文

在仓库根目录运行。预览使用模拟数据，顶部选择器可切换 `contributes.pages` 声明的四页。导入并启用后，到「选择页面」逐项点「接管页面」，或点「应用全部页面」。其他页面和外观不变。从扩展标签打开仍显示枫渡首页。

| 想修改 | 打开 |
| --- | --- |
| `home` 标题、按钮、实例切换 | `main.js` 的 `home`、`library` |
| `mods` 管理模组 | `mods` 绘制列表。输入名称筛选，切换开关时重新核对实例和完整文件名，随后刷新列表 |
| `modSearch` 添加模组 | `find` 附上当前游戏版本和识别出的加载器。点搜索才查询 Modrinth，点结果打开玩家选择的详情页 |
| `settings` 设置 | `prefs` 在启动器与游戏画面间切换。支持全屏、隐藏闪电、视野和菜单模糊 |
| 资源与任务 | 顶部「资源」可选四种类型。`jobs` 展示任务进度与取消操作 |
| 图标、落叶、入场 | `lib/ink.js`、`lib/spring.js` |
| 背景和玻璃 | `assets/dusk.png` 是背景。可变大小的面板用 `backdrop` 实时绘制 |

在「切换实例」里，悬停每行的「…」打开快捷面板。点击「置顶实例」把它排在枫渡列表最前面，再点可取消。另一项可切换到该实例，当前行则打开实例概览。点击行本身仍可直接选择。`storage` 只保存一个置顶 ID，原生排序不变。代码见 `library → actionsFor`。

点「切换实例」查看移入二级面板的账号徽标。预览默认窗口 900 × 560 和宽窗口 1080 × 680 显示头像与名称，最小窗口 820 × 480 只显示圆形头像。整页可用区依次是 900 × 522、1080 × 642 和 820 × 442。左键打开账号菜单，右键只有启用快捷操作后才跳转。它是 `library` 中的 `scene.account`，保留玩家选用的快捷操作。

`ctx.app.page` 决定入口。「返回」先退回内部页面，从添加模组返回模组列表。游戏运行时禁用模组开关。缺少缓存的模组仍显示文件名。

菜单通过 `ctx.router` 切页，返回会回到上一页。列表把真实 ID 存入 `ctx.state.cards`，点击时再核对，避免列表重新排序后选错。切换分类和调整窗口不会发起搜索。运行中的实例禁用启动。

用[玻璃材质工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-CN&demo=horizon)更换背景与取样区域，导出素材后保留同名文件。首页按钮材质在制作时采样，窗口改变时只缩放贴图。换背景或移动控件后需重新取样。

## 繁體中文

在儲存庫根目錄執行。預覽使用模擬資料，頂端選擇器可切換 `contributes.pages` 宣告的四頁。匯入並啟用後，到「選擇頁面」逐項點選「接管頁面」，或點選「套用全部頁面」。其他頁面與外觀不變。從擴充功能分頁開啟仍會顯示楓渡首頁。

| 想修改 | 開啟 |
| --- | --- |
| `home` 標題、按鈕、實例切換 | `main.js` 的 `home`、`library` |
| `mods` 管理模組 | `mods` 繪製清單。輸入名稱篩選，切換開關時重新核對實例與完整檔名，接著更新清單 |
| `modSearch` 新增模組 | `find` 附上目前遊戲版本與辨識出的載入器。點選搜尋才查詢 Modrinth，點結果開啟玩家選擇的詳細資料頁 |
| `settings` 設定 | `prefs` 可切換啟動器和遊戲畫面設定，支援全螢幕、隱藏閃電、視野與選單模糊 |
| 資源與工作 | 頂端「資源」可選四種類型。`jobs` 顯示工作進度與取消操作 |
| 圖示、落葉、進場 | `lib/ink.js`、`lib/spring.js` |
| 背景與玻璃 | `assets/dusk.png` 是背景。可變大小的面板用 `backdrop` 即時繪製 |

在「切換實例」裡，將游標停在每列的「…」開啟快捷面板。點選「置頂實例」使其排在楓渡清單最前面，再點即可取消。另一項可切換至該實例，目前列則開啟實例總覽。點選該列本身仍可直接選取。`storage` 只儲存一個置頂 ID，原生排序不變。程式碼見 `library → actionsFor`。

點選「切換實例」查看移入次面板的帳號徽章。預設視窗 900 × 560 與寬視窗 1080 × 680 顯示頭像和名稱，最小視窗 820 × 480 只顯示圓形頭像。整頁可用區依序為 900 × 522、1080 × 642 和 820 × 442。左鍵開啟帳號選單，右鍵只有啟用快捷操作後才跳轉。它是 `library` 裡的 `scene.account`，保留玩家選用的快捷操作。

`ctx.app.page` 決定入口。「返回」優先回到內部頁面，從新增模組返回模組清單。遊戲執行中停用模組開關。缺少快取時仍顯示檔名。

以 `ctx.router` 切頁。清單把實際 ID 存入 `ctx.state.cards`，點選時再次確認，避免重排後選錯。切換分類和調整視窗不會搜尋。執行中的實例無法再次啟動。

在[玻璃材質工坊](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=zh-TW&demo=horizon)更換背景和取樣區域，匯出後保留原檔名。首頁按鈕材質在製作時取樣，視窗改變時只縮放貼圖。更換背景或移動控制項後需重新取樣。

## English

Run from the repository root. The preview uses simulated data. Use its selector for the four routes in `contributes.pages`. After enabling Emberfall, open **Choose pages** to take over individual routes or **Apply all pages** for all four. Other routes and the theme stay intact. Opening its own tab still shows Emberfall Home.

| Change | Edit |
| --- | --- |
| `home` title, buttons and instance selection | `home` and `library` in `main.js` |
| `mods` | `mods` renders installed mods. Filter by name. Toggling rechecks the instance and exact filename before applying the change |
| `modSearch` | `find` passes the selected game version and recognized loader. Search queries Modrinth. A result opens the selected details provider |
| `settings` | `prefs` switches between Launcher and Game visuals. Try fullscreen, hiding lightning, FOV or menu blur |
| Browse and tasks | Browse supports four categories. `jobs` renders task progress and cancellation |
| Icons, leaves and entry motion | `lib/ink.js` and `lib/spring.js` |
| Background and glass | `assets/dusk.png` provides the background. Resizable panels use live `backdrop` effects |

Open **Switch** and hover over a row’s dots for its two actions. Pin or unpin the instance, then switch to it or open Overview for the current instance. Clicking the row directly still selects it. `storage` holds a single pinned ID. Native instance ordering stays intact. See `library → actionsFor`.

Choose **Switch** to see the account control inside the instance panel. The default 900 × 560 and wide 1080 × 680 previews show an avatar and name. The minimum 820 × 480 preview shows a round avatar. Scene areas are 900 × 522, 1080 × 642 and 820 × 442 respectively. Left-click opens the account menu. Right-click has no destination until the player chooses a shortcut. The `scene.account` layer in `library` keeps the player’s chosen shortcuts.

`ctx.app.page` selects the entry. Back follows local history first and returns Add mods to the installed list. Running games disable mod switches. Missing metadata falls back to filenames.

`ctx.router` keeps the page history. Rows store their IDs in `ctx.state.cards` and recheck the target on selection. Changing category or resizing never sends a search. Running instances cannot be launched again.

Use the [glass workshop](https://lumina-launcher.github.io/Lumina-Launcher/api/tools/glass/?lang=en&demo=horizon) to sample a new background. Save the exported assets with the original filenames. The baked home button textures scale with their controls. Rebuild it after changing the background or moving a control.

## 设计坐标 · 設計座標 · Design coordinates

1080 × 648 · `assets/` · MIT

| PNG | x | y | w | h | r |
| --- | ---: | ---: | ---: | ---: | ---: |
| `menu.png` | 724 | 34 | 308 | 50 | 25 |
| `play.png` | 64 | 505 | 200 | 64 | 27 |
| `switch.png` | 280 | 505 | 162 | 64 | 27 |
| `lens.png` | 978 | 546 | 54 | 54 | 27 |

```sh
node api/sdk/cli.mjs check my-home
node api/sdk/cli.mjs pack my-home
```
